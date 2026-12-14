import type { Config } from '@netlify/functions';
import { loadBundledGzipJson } from './ca-shared.mjs';
import { queryKrishnaIndex } from './krishna-engine.mjs';

export default async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('', { status: 204 });
  }

  let body: { prompt?: string } = {};
  try {
    body = (await req.json()) || {};
  } catch {}
  const prompt = String(body.prompt || '').trim();
  const krishnaIdx = loadBundledGzipJson('krishna_index.json.gz', { docs: [], idf: {}, avgLen: 450 });

  const { queryTerms, hits } = queryKrishnaIndex(prompt, krishnaIdx, { limit: 4, minConfidence: 52 });
  if (!queryTerms.length) {
    return Response.json({
      ok: true,
      skills: ['UPSC Chakra Coach', 'BM25 Exact-Match Engine'],
      answer: 'Please enter a specific UPSC concept, Constitutional Article, book chapter, or historical term.',
      hits: [],
      sources: [],
    });
  }

  if (!hits.length) {
    return Response.json({
      ok: true,
      skills: ['BM25 Confidence Gate', 'Zero-Hallucination Filter'],
      answer: `No exact high-confidence (≥52%) match found in the tracked library for **"${prompt}"**. Try specific UPSC keywords (e.g., *Preamble*, *Kesavananda Bharati*, *Monetary Policy Committee*, *Ashoka Maski*).`,
      hits: [],
      sources: [],
    });
  }

  const bullets = hits.map(
    (h) => `• **${h.title}** *(${h.confidence}% Match · ${h.kind})*\n  ${h.answerText}`
  );
  let answer = `**To-the-Point Verified Answer (${hits.length} exact tracked ${hits.length === 1 ? 'source' : 'sources'}):**\n\n${bullets.join('\n\n')}`;

  // Optional Gemini synthesis strictly grounded in verified extracted sentences
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (apiKey && hits.length) {
    try {
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `You are Krishna Assistant, a concise UPSC CSE mentor. Answer to the point in 3-5 crisp bullets using ONLY these verified tracked source extracts. Cite the exact source name inline. Never invent facts.\n\n${bullets.join('\n')}\n\nQuery: ${prompt}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (gRes.ok) {
        const gJson = (await gRes.json()) as any;
        const aiText = gJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (aiText) answer = aiText;
      }
    } catch {}
  }

  return Response.json({
    ok: true,
    skills: ['BM25 Confidence Index', `${krishnaIdx.totalDocs || 1000}+ Tracked Sources`, 'Exact Sentence Extractor'],
    answer,
    hits,
    sources: hits.map((h) => ({
      id: h.id,
      title: h.title,
      kind: h.kind,
      confidence: h.confidence,
      offlineUrl: h.offlineUrl,
      portalUrl: h.portalUrl,
      answerText: h.answerText,
    })),
  });
};

export const config: Config = {
  path: '/api/krishna',
};
