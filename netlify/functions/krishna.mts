import type { Config } from '@netlify/functions';
import { loadBundledGzipJson, loadBundledJson } from './ca-shared.mjs';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'show', 'open',
  'tell', 'about', 'explain', 'find', 'give', 'please', 'into', 'are', 'was',
]);

function extractTerms(q = '') {
  return String(q)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function snippetAround(fullText = '', terms = []) {
  const txt = String(fullText || '').replace(/\s+/g, ' ').trim();
  if (!txt) return '';
  const low = txt.toLowerCase();
  for (const t of terms) {
    const idx = low.indexOf(t);
    if (idx !== -1) {
      const start = Math.max(0, idx - 80);
      return (start > 0 ? '...' : '') + txt.slice(start, start + 340) + '...';
    }
  }
  return txt.slice(0, 320);
}

export default async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('', { status: 204 });
  }

  let body: { prompt?: string } = {};
  try {
    body = (await req.json()) || {};
  } catch {}
  const prompt = String(body.prompt || '').trim();
  const terms = extractTerms(prompt);
  if (!terms.length) {
    return Response.json({
      ok: true,
      skills: ['UPSC Chakra Coach', 'Full-Text Knowledge DB'],
      answer: 'Provide a topic, standard book chapter, PYQ keyword, or Mains question for deep full-text retrieval.',
    });
  }

  const refBooks = loadBundledJson('reference_books.json', { chapters: [] });
  const kt = loadBundledGzipJson('knowledge_texts.json.gz', { refTexts: {}, sarTexts: {} });

  const scoredChapters = (refBooks.chapters || [])
    .map((ch: Record<string, any>) => {
      const fullTxt = kt.refTexts?.[ch.id] || ch.excerpt || '';
      const hay = `${ch.bookTitle || ''} ${ch.title || ''} ${ch.coreSummary || ''} ${fullTxt.slice(0, 8000)}`.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if ((ch.title || '').toLowerCase().includes(t)) score += 6;
        if ((ch.bookTitle || '').toLowerCase().includes(t)) score += 3;
        if (hay.includes(t)) score += 2;
      }
      return { ch, score, fullTxt };
    })
    .filter((x: { score: number }) => x.score > 0)
    .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
    .slice(0, 3);

  const scoredSarrthi = Object.values(kt.sarTexts || {})
    .map((sr: any) => {
      const hay = `${sr.title || ''} ${sr.subject || ''} ${sr.coreSummary || ''} ${(sr.fullText || '').slice(0, 5000)}`.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if ((sr.title || '').toLowerCase().includes(t)) score += 5;
        if (hay.includes(t)) score += 2;
      }
      return { sr, score };
    })
    .filter((x: { score: number }) => x.score > 0)
    .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
    .slice(0, 3);

  const passages = [
    ...scoredChapters.map(
      ({ ch, fullTxt }: { ch: Record<string, any>; fullTxt: string }) =>
        `• **${ch.bookTitle} · Ch.${ch.chNum}: ${ch.title}** — ${snippetAround(fullTxt, terms)}`
    ),
    ...scoredSarrthi.map(
      ({ sr }: { sr: Record<string, any> }) =>
        `• **Sarrthi (${sr.subject}): ${sr.title}** — ${snippetAround(sr.fullText || sr.coreSummary, terms)}`
    ),
  ];

  // Optional Gemini enhancement if GEMINI_API_KEY is configured in environment
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (apiKey && passages.length) {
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
                    text: `You are Krishna Assistant, UPSC CSE mentor. Answer concisely using ONLY these verified book/lecture excerpts:\n\n${passages.join('\n')}\n\nUser Query: ${prompt}`,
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
        if (aiText) {
          return Response.json({
            ok: true,
            skills: ['Krishna AI + Knowledge Archive', 'Topic & Mains Tutor'],
            answer: aiText,
          });
        }
      }
    } catch {}
  }

  return Response.json({
    ok: true,
    skills: ['Full-Text Knowledge DB (541 Refs + 474 Sarrthi)', 'Topic & Mains Tutor'],
    answer: passages.length
      ? `**Direct Full-Text Archive Matches:**\n${passages.join('\n')}`
      : '',
  });
};

export const config: Config = {
  path: '/api/krishna',
};
