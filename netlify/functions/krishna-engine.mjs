/**
 * Shared Precision Indexing, BM25 Confidence Scoring & Sentence-Level Extractor
 * Used by BOTH Netlify serverless (`krishna.mts`) and local Express/HTTP (`server.mjs`).
 */

export const KRISHNA_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'which', 'where',
  'when', 'why', 'how', 'who', 'whom', 'whose', 'show', 'open', 'tell', 'about',
  'explain', 'describe', 'discuss', 'examine', 'evaluate', 'analyze', 'analyse',
  'find', 'give', 'please', 'into', 'are', 'was', 'were', 'been', 'being', 'have',
  'has', 'had', 'does', 'did', 'will', 'would', 'should', 'could', 'can', 'may',
  'note', 'notes', 'chapter', 'chapters', 'book', 'books', 'source', 'sources',
  'topic', 'topics', 'detail', 'details', 'summary', 'highlights', 'key', 'facts',
  'pointers', 'upsc', 'prelims', 'mains', 'exam', 'question', 'answer', 'paper',
  'lakshmikanth', 'laxmikanth', 'spectrum', 'shankar', 'ncert', 'sarrthi',
  'search', 'read', 'inspect', 'get', 'list', 'all', 'its', 'their', 'your',
]);

export function tokenizeKrishnaTerms(text = '') {
  const tokens = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ''))
    .filter((w) => w.length >= 3 && !KRISHNA_STOPWORDS.has(w));
  return Array.from(new Set(tokens));
}

function cleanReadableText(raw = '') {
  return String(raw || '')
    .replace(/\u0000/g, ' ')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isCleanSentence(s = '') {
  if (s.length < 28 || s.length > 340) return false;
  if (/\.{4,}|table of contents|page \d+ of \d+|all rights reserved|telegram\.me|t\.me\/|http[s]?:\/\/|©/i.test(s)) {
    return false;
  }
  const letters = (s.match(/[a-zA-Z]/g) || []).length;
  if (letters / s.length < 0.58) return false;
  return true;
}

export function extractExactAnsweringSentences(doc, queryTerms, cleanPhrase, idfMap = {}) {
  const combined = cleanReadableText(`${doc.subtitle || ''}. ${doc.body || ''}`);
  if (!combined) return [];

  const rawSentences = combined.split(/(?<=[.!?])\s+/);
  const scored = [];
  const seen = new Set();

  for (const sRaw of rawSentences) {
    const s = sRaw.trim();
    if (!isCleanSentence(s)) continue;
    const low = s.toLowerCase();
    const key = low.slice(0, 65);
    if (seen.has(key)) continue;

    let hitCount = 0;
    let idfSum = 0;
    for (const t of queryTerms) {
      if (new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(low)) {
        hitCount += 1;
        idfSum += Number(idfMap[t] || 2.0);
      }
    }
    if (hitCount === 0) continue;

    // Require >=2 term hits for 3+ term queries if sentence is only hitting generic words
    const exactPhraseHit = cleanPhrase.length >= 6 && low.includes(cleanPhrase);
    if (queryTerms.length >= 2 && hitCount === 1 && !exactPhraseHit && idfSum < 2.2) {
      continue;
    }

    let score = hitCount * 12 + idfSum * 4;
    if (exactPhraseHit) score += 28;
    if (/\b(article\s+\d+|committee|commission|amendment|19\d\d|20\d\d|supreme court|defined|means|enacted|percent|%)\b/i.test(s)) {
      score += 5;
    }
    seen.add(key);
    scored.push({ s, score, hitCount });
  }

  scored.sort((a, b) => b.score - a.score || b.hitCount - a.hitCount);
  return scored.slice(0, 2).map((x) => x.s);
}

/**
 * Confidence-gated retrieval over indexed docs (`docs` array + `idf` dictionary).
 * Only returns hits with confidence >= 52% and >= 65% term coverage.
 */
export function queryKrishnaIndex(prompt, indexData, { limit = 4, minConfidence = 52 } = {}) {
  const queryTerms = tokenizeKrishnaTerms(prompt);
  if (!queryTerms.length) {
    return { queryTerms: [], hits: [] };
  }

  const cleanPhrase = queryTerms.join(' ');
  const docs = indexData?.docs || [];
  const idfMap = indexData?.idf || {};
  const avgLen = indexData?.avgLen || 450;
  const k1 = 1.4;
  const b = 0.65;

  const termRegexes = queryTerms.map((t) => ({
    term: t,
    idf: Number(idfMap[t] || 2.2),
    reWord: new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'gi'),
  }));

  const scored = [];

  for (const doc of docs) {
    const titleLow = (doc.title || '').toLowerCase();
    const subLow = (doc.subtitle || '').toLowerCase();
    const kwLow = (doc.keywords || '').toLowerCase();
    const bodyLow = (doc.body || '').toLowerCase();
    const fullLow = `${titleLow} ${subLow} ${kwLow} ${bodyLow}`;

    let matchedCount = 0;
    let bm25Raw = 0;
    let titleHitCount = 0;
    const docLen = Math.max(40, Number(doc.len) || bodyLow.split(/\s+/).length);
    const lenNorm = 1 - b + b * (docLen / avgLen);

    for (const { term, idf, reWord } of termRegexes) {
      reWord.lastIndex = 0;
      const inTitle = titleLow.includes(term) ? 1 : 0;
      const inSub = subLow.includes(term) ? 1 : 0;
      const inKw = kwLow.includes(term) ? 1 : 0;
      const bodyMatches = bodyLow.match(reWord);
      const tfBody = bodyMatches ? bodyMatches.length : 0;

      if (inTitle || inSub || inKw || tfBody > 0) {
        matchedCount += 1;
        if (inTitle) titleHitCount += 1;
        const weightedTf = tfBody + inTitle * 4 + inKw * 2.5 + inSub * 1.5;
        const tfNorm = (weightedTf * (k1 + 1)) / (weightedTf + k1 * lenNorm);
        bm25Raw += idf * tfNorm;
      }
    }

    if (matchedCount === 0) continue;

    const coverage = matchedCount / queryTerms.length;
    const hasExactPhraseInTitleOrBody =
      cleanPhrase.length >= 6 && (titleLow.includes(cleanPhrase) || fullLow.includes(cleanPhrase));

    // Strict Coverage Gate: reject accidental 1-word matches on multi-term queries
    if (queryTerms.length === 1 && coverage < 1) continue;
    if (queryTerms.length === 2 && coverage < 1 && !hasExactPhraseInTitleOrBody) continue;
    if (queryTerms.length >= 3 && coverage < 0.65 && !hasExactPhraseInTitleOrBody) continue;

    const covPts = coverage * 45;
    const bm25Pts = 30 * (bm25Raw / (bm25Raw + 5.5));
    const titlePts = (titleHitCount / queryTerms.length) * 15;
    const phrasePts = titleLow.includes(cleanPhrase)
      ? 12
      : fullLow.includes(cleanPhrase)
      ? 8
      : 0;

    const confidence = Math.min(99, Math.round(covPts + bm25Pts + titlePts + phrasePts));
    if (confidence < minConfidence) continue;

    const exactSentences = extractExactAnsweringSentences(doc, queryTerms, cleanPhrase, idfMap);
    // Reject if the body doesn't actually contain any clean supporting sentence or summary when query is deep
    const answerText =
      exactSentences.length > 0
        ? exactSentences.join(' ')
        : cleanReadableText(doc.subtitle || doc.body || '').slice(0, 260);

    if (!answerText) continue;

    scored.push({
      id: doc.id,
      kind: doc.kind,
      title: doc.title,
      subtitle: doc.subtitle,
      offlineUrl: doc.offlineUrl || '',
      portalUrl: doc.portalUrl || '',
      confidence,
      coverage: Math.round(coverage * 100),
      exactSentences: exactSentences.length ? exactSentences : [answerText],
      answerText,
    });
  }

  scored.sort((a, b) => b.confidence - a.confidence || b.coverage - a.coverage);
  const deduped = [];
  const seenTitles = new Set();
  for (const h of scored) {
    const tk = h.title.toLowerCase().replace(/\s+/g, ' ').trim();
    if (seenTitles.has(tk)) continue;
    seenTitles.add(tk);
    deduped.push(h);
    if (deduped.length >= limit) break;
  }
  return {
    queryTerms,
    hits: deduped,
  };
}
