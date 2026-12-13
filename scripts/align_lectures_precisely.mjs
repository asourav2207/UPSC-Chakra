#!/usr/bin/env node
/**
 * High-Precision Vision-OCR + TF-IDF Lecture, Class Notes, Split Reference Book,
 * Test/Assignment & Rank 1-10 Topper Alignment Engine + History Optional Enrichment
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const DB_PATH = path.join(ROOT, 'db', 'upsc_chakra.db');

const readJson = (relOrAbs, fallback = null) => {
  const p = path.isAbsolute(relOrAbs) ? relOrAbs : path.join(ROOT, relOrAbs);
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
};

const sqlEsc = (val) => {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
};

const normalizeUrlKey = (u = '') =>
  String(u)
    .replace(/^https?:\/\/sarrthiias\.com\/study-v2\/notes\?pdf=/, '')
    .split('&permissions=')[0]
    .trim();

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'was', 'were',
  'will', 'have', 'has', 'had', 'not', 'but', 'can', 'also', 'all', 'its', 'such',
  'which', 'their', 'they', 'them', 'been', 'being', 'more', 'most', 'other', 'some',
  'only', 'over', 'under', 'between', 'among', 'after', 'before', 'during', 'through',
  'about', 'part', 'notes', 'class', 'lecture', 'lectures', 'chapter', 'chapters',
  'eng', 'english', 'hindi', 'sarrthi', 'ias', 'upsc', 'cse', 'gs', 'mmp', 'plus',
  'batch', 'live', 'foundation', 'merged', 'merge', 'pdf', 'handout', 'pyq', 'pyqs',
  'questions', 'solutions', 'assignment', 'test', 'session', 'sessions', 'page',
  'india', 'indian', 'government', 'state', 'states', 'system', 'act', 'acts',
]);

function tokenize(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d{4,}$/.test(w));
}

function buildTfMap(tokens) {
  const tf = new Map();
  for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
  return tf;
}

function computeCosine(tfA, tfB, idfMap) {
  if (!tfA.size || !tfB.size) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [term, count] of tfA.entries()) {
    const w = (1 + Math.log(count)) * (idfMap.get(term) || 1);
    normA += w * w;
    const bCount = tfB.get(term);
    if (bCount) {
      const wb = (1 + Math.log(bCount)) * (idfMap.get(term) || 1);
      dot += w * wb;
    }
  }
  for (const [term, count] of tfB.entries()) {
    const wb = (1 + Math.log(count)) * (idfMap.get(term) || 1);
    normB += wb * wb;
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function extractSentences(rawText = '') {
  return String(rawText)
    .replace(/\[P\d+\]/g, ' ')
    .replace(/\.{3,}/g, ' ')
    .replace(/\r?\n+/g, '. ')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30 && s.length <= 260 && !/sarrthiias|static\.pw|http/i.test(s) && !/^page\s*\d+$/i.test(s));
}

function buildStructuredInsights(rawText = '', fallbackTitle = '') {
  const clean = String(rawText || '').replace(/\[P\d+\]/g, ' ').replace(/\s+/g, ' ').trim();
  const sents = extractSentences(rawText);
  const coreSummary = sents.slice(0, 3).join(' ').slice(0, 420) || clean.slice(0, 360) || `${fallbackTitle} — Extracted UPSC study notes & annotations.`;
  const prelimsFacts = sents
    .filter((s) => /\b(\d{4}|article|amendment|act|committee|treaty|article\s+\d+|section|scheme|mission|index|rbi|sebi|niti|court|dynasty|battle|movement)\b/i.test(s))
    .slice(0, 6);
  const mainsApplications = sents
    .filter((s) => /\b(significance|impact|challenge|reform|implication|criticism|federal|governance|growth|inclusion|strategy|historiography|perspective|dimension)\b/i.test(s))
    .slice(0, 5);
  const tokens = tokenize(clean);
  const freq = new Map();
  for (const t of tokens) freq.set(t, (freq.get(t) || 0) + 1);
  const keyConcepts = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([w]) => w.replace(/\b\w/g, (c) => c.toUpperCase()));
  return {
    coreSummary,
    keyConcepts,
    prelimsFacts: prelimsFacts.length ? prelimsFacts : sents.slice(0, 4),
    mainsApplications: mainsApplications.length ? mainsApplications : sents.slice(1, 4),
    excerpt: clean.slice(0, 4000),
  };
}

// ============================================================================
// 1. Load All Extracted Corpora
// ============================================================================
console.log('Loading corpora...');
const sarrthi = readJson('src/data/sarrthi.json');
const refBooks = readJson('src/data/reference_books.json');
const syllabus = readJson('src/data/syllabus.json');
const topicDiscussions = readJson('src/data/topic_discussions.json');
const historyOptional = readJson('src/data/history_optional.json');
const vivekRaw = readJson('src/data/vivek_singh_mcqs.json', { items: [] });
const vivekMcqs = Array.isArray(vivekRaw) ? vivekRaw : (vivekRaw.items || []);
const questionsRaw = readJson('src/data/questions.json', { questions: [] });
const pyqList = Array.isArray(questionsRaw) ? questionsRaw : (questionsRaw.questions || []);

const sarrthiOcrArr = readJson('/tmp/sarrthi_pdf_texts_ocr.json', readJson('/tmp/sarrthi_pdf_texts.json', []));
const extractedChapters = readJson('/tmp/extracted_chapters.json', []);
const topperTexts = readJson('/tmp/topper_extracted_texts.json', []);
const telegramPosts = readJson('/tmp/telegram_scraped_posts.json', []);
const selfStudyTopics = readJson('/tmp/selfstudyhistory_scraped.json', []);

const ocrByKey = new Map();
for (const entry of sarrthiOcrArr) {
  ocrByKey.set(normalizeUrlKey(entry.key), entry);
}

// Build global IDF across Sarrthi texts + Ref Chapters + Topper Extracts
const allDocTokens = [];
const refFullTextMap = new Map();
for (const ch of extractedChapters) {
  refFullTextMap.set(ch.id, `${ch.bookTitle || ''} ${ch.title || ''} ${(ch.fullText || '').slice(0, 12000)}`);
  allDocTokens.push(new Set(tokenize(refFullTextMap.get(ch.id))));
}
for (const entry of sarrthiOcrArr) {
  allDocTokens.push(new Set(tokenize((entry.text || '').slice(0, 10000))));
}
for (const tp of topperTexts) {
  allDocTokens.push(new Set(tokenize(`${tp.title} ${tp.text || ''}`)));
}
const dfMap = new Map();
for (const docSet of allDocTokens) {
  for (const term of docSet) dfMap.set(term, (dfMap.get(term) || 0) + 1);
}
const N_DOCS = Math.max(1, allDocTokens.length);
const idfMap = new Map();
for (const [term, df] of dfMap.entries()) {
  idfMap.set(term, Math.log((N_DOCS + 1) / (df + 1)) + 1);
}

console.log(`Loaded: Sarrthi items=${sarrthi.items.length}, OCR texts=${ocrByKey.size}, Ref chapters=${extractedChapters.length}, Topper PDFs=${topperTexts.length}, Telegram=${telegramPosts.length}, SelfStudy=${selfStudyTopics.length}`);

// ============================================================================
// 2. Fix MicroTopic Classification & Enrich Sarrthi PDFs with Vision-OCR Text
// ============================================================================
const POLITY_TOPIC_RULES = [
  { regex: /historical background|making of the constitution|preamble|salient features|sources of the indian|schedules of|union and its territory|citizenship/i, mt: 'PRE-POL-01' },
  { regex: /fundamental rights|directive principles|dpsp|fundamental duties|basic structure|amendment of the indian/i, mt: 'PRE-POL-01' },
  { regex: /union executive|president|vice president|prime minister|council of ministers|parliament|state executive|state legislature|judiciary|supreme court|high court|key judgements/i, mt: 'PRE-POL-02' },
  { regex: /federal|centre state|inter[- ]state|local self government|panchayat|municipal|constitutional bodies|non[- ]constitutional|nhrc|ncpcr|ncw|ncm|election|rpa|anti[- ]defection|cooperative|official languages|special provisions|union territories|scheduled and tribal/i, mt: 'PRE-POL-03' },
  { regex: /governance|lokpal|lokayukta|corruption|rti|citizen'?s charter|right to information/i, mt: 'GS2-GOV-01' },
];

const ECO_TOPIC_RULES = [
  { regex: /national income|basic concepts of economics|money and monetary|functions of rbi|banking|nabard|nbfc/i, mt: 'PRE-ECO-01' },
  { regex: /capital market|inflation|fiscal policy|budgeting|annual financial|gst|external sector|balance of payment/i, mt: 'PRE-ECO-02' },
  { regex: /poverty|inequality|unemployment|wto|agriculture|inclusive|infrastructure/i, mt: 'PRE-ECO-03' },
];

const mtMetaMap = new Map((syllabus.microTopics || []).map((m) => [m.id, m]));
const nonLectureItems = sarrthi.items.filter((x) => x.kind !== 'Lecture' && x.offlinePdf);

function getItemOcrText(item) {
  const key = normalizeUrlKey(item.url || (item.attachments && item.attachments[0]) || '');
  const ocr = ocrByKey.get(key);
  return ocr?.text || '';
}

let fixedMtCount = 0;
let ocrEnrichedCount = 0;
const itemTfMap = new Map();

for (const item of sarrthi.items) {
  const rawOcr = getItemOcrText(item);
  if (rawOcr.length > 150) ocrEnrichedCount++;

  // Fix misclassified Polity / Economy / History microTopicIds
  if (item.subject === 'Indian Polity') {
    const labelStr = `${item.name} ${rawOcr.slice(0, 600)}`;
    for (const rule of POLITY_TOPIC_RULES) {
      if (rule.regex.test(labelStr)) {
        if (item.microTopicId !== rule.mt) {
          item.microTopicId = rule.mt;
          item.microTopicTitle = mtMetaMap.get(rule.mt)?.title || item.microTopicTitle;
          fixedMtCount++;
        }
        break;
      }
    }
  } else if (item.subject === 'Indian Economy' && item.kind !== 'Lecture') {
    const labelStr = `${item.name} ${rawOcr.slice(0, 600)}`;
    for (const rule of ECO_TOPIC_RULES) {
      if (rule.regex.test(labelStr)) {
        if (item.microTopicId !== rule.mt) {
          item.microTopicId = rule.mt;
          item.microTopicTitle = mtMetaMap.get(rule.mt)?.title || item.microTopicTitle;
          fixedMtCount++;
        }
        break;
      }
    }
  }

  // Recompute enriched insights for non-lecture PDFs
  if (item.kind !== 'Lecture') {
    const fullText = `${item.name} ${item.unit || ''} ${rawOcr}`;
    item._ocrText = rawOcr;
    item._insights = buildStructuredInsights(fullText, item.name);
    itemTfMap.set(item.offlinePdf || item.name, buildTfMap(tokenize(fullText.slice(0, 12000))));
  }
}
console.log(`Updated microTopicId on ${fixedMtCount} items; OCR text available on ${ocrEnrichedCount} Sarrthi items.`);

// ============================================================================
// 3. Precompute TF Vectors for Reference Chapters & Topper Notes
// ============================================================================
const refTfMap = new Map();
const refMetaMap = new Map();
for (const ch of extractedChapters) {
  const meta = refBooks.chapters.find((c) => c.id === ch.id) || ch;
  refMetaMap.set(ch.id, meta);
  refTfMap.set(ch.id, buildTfMap(tokenize(`${ch.bookTitle} ${ch.title} ${ch.title} ${(ch.fullText || '').slice(0, 10000)}`)));
}

const gsTopperDocs = topperTexts.filter((t) => !t.offlineUrl.includes('/history-optional/'));
const histOptTopperDocs = topperTexts.filter((t) => t.offlineUrl.includes('/history-optional/'));

const topperTfList = topperTexts.map((t) => ({
  ...t,
  tf: buildTfMap(tokenize(`${t.title} ${t.subject} ${t.period} ${(t.text || '').slice(0, 12000)}`)),
  sents: extractSentences(t.text || ''),
}));

function pickTopperValueAdditions(queryText, queryTf, subjectHint = '', limit = 3) {
  const subjLow = String(subjectHint).toLowerCase();
  const qTokens = new Set(tokenize(queryText));
  const scored = [];
  for (const tp of topperTfList) {
    // Isolate domain-specific iTopper/optional notes cleanly
    if (!subjLow.includes('history') && tp.offlineUrl.includes('/history-optional/')) continue;
    const tpMeta = `${tp.title} ${tp.subject} ${tp.period}`.toLowerCase();
    if (/architecture|art\s*&\s*culture|ancient|medieval/.test(tpMeta) && !/history|culture|society|gs\s*1/.test(subjLow)) continue;
    if (/indian\s*economy|inflation|unemployment|infrastructure|industry/.test(tpMeta) && !/economy|infra|agri|gs\s*3/.test(subjLow)) continue;
    if (/indian\s*polity|governance/.test(tpMeta) && !/polity|governance|gs\s*2/.test(subjLow)) continue;
    if (/environment/.test(tpMeta) && !/environment|disaster|gs\s*3/.test(subjLow)) continue;
    if (/geography/.test(tpMeta) && !/geography|gs\s*1/.test(subjLow)) continue;

    let sim = computeCosine(queryTf, tp.tf, idfMap);
    if (subjLow.includes('polity') && /polity|governance|constitution|aditya|shakti|animesh|anudeep|itopper/.test(tpMeta)) sim += 0.1;
    if (subjLow.includes('economy') && /economy|infra|industry|employment|itopper|pradeep|aditya|shakti/.test(tpMeta)) sim += 0.1;
    if (subjLow.includes('history') && /history|architecture|pradeep|shruti|ancient|modern|deeksha|civilsdaily/.test(tpMeta)) sim += 0.1;
    if ((subjLow.includes('ethics') || subjLow.includes('gs 4')) && /ethics|gs-4|anudeep|shruti/.test(tpMeta)) sim += 0.16;
    if (subjLow.includes('essay') && /essay|ishita|anudeep/.test(tpMeta)) sim += 0.16;
    if (/geography|environment|society/.test(subjLow) && /geography|environment|society|northstar|animesh|shakti|aditya/.test(tpMeta)) sim += 0.1;
    if (sim > 0.04) scored.push({ tp, sim });
  }
  scored.sort((a, b) => b.sim - a.sim);

  const additions = [];
  const usedToppers = new Set();
  for (const { tp } of scored) {
    if (usedToppers.has(tp.topper) && additions.length >= 2) continue;
    usedToppers.add(tp.topper);
    // Find best matching sentence/pointer from this topper's text
    let bestSent = '';
    let bestHits = -1;
    for (const s of tp.sents) {
      const sToks = tokenize(s);
      let hits = 0;
      for (const w of sToks) if (qTokens.has(w)) hits++;
      if (hits > bestHits) {
        bestHits = hits;
        bestSent = s;
      }
    }
    const pointer = bestSent
      ? bestSent.slice(0, 220)
      : `${tp.title}: Review topper framework, structured subheadings, constitutional articles/data & diagram examples.`;
    additions.push({
      id: tp.id,
      topper: tp.topper,
      title: tp.title,
      pointer,
      offlineUrl: tp.offlineUrl,
      remoteUrl: tp.remoteUrl || '',
      pageCount: tp.pageCount,
      sizeMB: tp.sizeMB,
    });
    if (additions.length >= limit) break;
  }
  return additions;
}

// ============================================================================
// 4. High-Precision Lecture-by-Lecture Transcript/Handout Alignment
// ============================================================================

// Helper: Extract integer number after keyword like Lecture / Class / CH
function extractNum(str, pattern) {
  const m = String(str || '').match(pattern);
  return m ? parseInt(m[1], 10) : null;
}

// Polity thematic progression across 57 Foundation lectures + Laxmikanth/Puri topics
const POLITY_SYLLABUS_BANDS = [
  { maxSeq: 3, keywords: ['historical background', 'making of the constitution', 'preamble', 'salient features', 'sources of the constitution'], noteMatch: /historical|making|preamble|salient|sources/i, refHint: /historical background|making|preamble|salient|sources/i },
  { maxSeq: 6, keywords: ['schedules', 'union and its territory', 'citizenship'], noteMatch: /schedules|union and its territory|citizenship/i, refHint: /union and its territory|citizenship|preamble|salient|schedules/i },
  { maxSeq: 15, keywords: ['fundamental rights', 'article 12', 'article 14', 'article 19', 'article 21', 'writs', 'basic structure', 'amendment'], noteMatch: /fundamental rights|basic structure|amendment/i, refHint: /fundamental rights|amendment|basic structure/i },
  { maxSeq: 22, keywords: ['directive principles', 'dpsp', 'fundamental duties', 'parliamentary system', 'federal system', 'centre state relations', 'inter state', 'emergency provisions'], noteMatch: /directive principles|fundamental duties|system of government|centre state|emergency|special provisions|cooperative/i, refHint: /directive principles|fundamental duties|parliamentary system|federal system|centre-state|inter-state|emergency/i },
  { maxSeq: 32, keywords: ['union executive', 'president', 'vice president', 'prime minister', 'council of ministers', 'state executive', 'governor', 'chief minister'], noteMatch: /union executive|state executive|executive/i, refHint: /president|vice-president|prime minister|council of ministers|governor|chief minister/i },
  { maxSeq: 44, keywords: ['parliament', 'lok sabha', 'rajya sabha', 'money bill', 'parliamentary committees', 'state legislature', 'judiciary', 'supreme court', 'high court', 'judicial review'], noteMatch: /parliament|state legislature|judiciary|key judgements/i, refHint: /parliament|state legislature|supreme court|high court|judicial/i },
  { maxSeq: 51, keywords: ['local self government', 'panchayati raj', 'municipalities', 'union territories', 'scheduled and tribal areas', 'official languages', 'special provisions', 'cooperative'], noteMatch: /local self government|union territories|special provisions|official languages|cooperative/i, refHint: /panchayati|municipal|union territories|scheduled and tribal|special provisions|language/i },
  { maxSeq: 999, keywords: ['constitutional bodies', 'non constitutional bodies', 'election commission', 'rpa', 'nhrc', 'ncw', 'ncm', 'ncpcr', 'lokpal', 'rti', 'governance', 'citizen charter'], noteMatch: /constitutional bodies|non-constitutional|election|rpa|nhrc|ncpcr|ncw|ncm|lokpal|corruption|rti|citizen|governance/i, refHint: /election commission|upsc|finance commission|cag|attorney general|niti|nhrc|lokpal|anti-defection/i },
];

const ECONOMY_SYLLABUS_BANDS = [
  { maxSeq: 7, keywords: ['basic concepts', 'national income accounting', 'gdp', 'gnp', 'macroeconomics', 'circular flow'], noteMatch: /basic concepts|national income/i, refHint: /macroeconomics|national income|basic concepts|gdp/i },
  { maxSeq: 17, keywords: ['money and monetary policy', 'rbi', 'banking', 'repo', 'crr', 'slr', 'basel', 'nbfc', 'nabard'], noteMatch: /money and monetary|monetary policy|functions of rbi|banking|nabard/i, refHint: /money|banking|monetary policy|rbi/i },
  { maxSeq: 26, keywords: ['inflation', 'cpi', 'wpi', 'capital markets', 'sebi', 'stock market', 'bond', 'g-sec'], noteMatch: /inflation|capital markets/i, refHint: /inflation|capital market|financial market/i },
  { maxSeq: 36, keywords: ['government budgeting', 'fiscal policy', 'annual financial statement', 'frbm', 'gst', 'taxation'], noteMatch: /budgeting|fiscal policy|annual financial|gst/i, refHint: /budget|fiscal|taxation|gst/i },
  { maxSeq: 47, keywords: ['external sector', 'balance of payments', 'bop', 'forex', 'exchange rate', 'wto', 'agriculture', 'fdi'], noteMatch: /external sector|wto/i, refHint: /external sector|balance of payment|open economy|trade|wto/i },
  { maxSeq: 999, keywords: ['poverty', 'inequality', 'unemployment', 'inclusive growth', 'human capital', 'infrastructure'], noteMatch: /poverty|inequality|unemployment/i, refHint: /poverty|unemployment|inclusive|human capital|infrastructure|reforms/i },
];

// Build lookup pools of non-lecture items grouped by subject
const bySubjectPool = new Map();
for (const it of nonLectureItems) {
  if (!bySubjectPool.has(it.subject)) bySubjectPool.set(it.subject, []);
  bySubjectPool.get(it.subject).push(it);
}
// Also index Objective Tests (no offlinePdf)
const objTestsBySubject = new Map();
for (const it of sarrthi.items.filter((x) => x.kind.includes('Objective Test'))) {
  if (!objTestsBySubject.has(it.subject)) objTestsBySubject.set(it.subject, []);
  objTestsBySubject.get(it.subject).push(it);
}

// Lookup numbered handouts for Economy (Class - N - Handout) and History (Lec N / Lecture N)
const ecoHandoutByNum = new Map();
for (const it of bySubjectPool.get('Indian Economy') || []) {
  const n = extractNum(it.name, /class\s*-\s*(\d+)\s*-\s*handout/i);
  if (n && !ecoHandoutByNum.has(n)) ecoHandoutByNum.set(n, it);
}
const histHandoutByNum = new Map();
for (const it of bySubjectPool.get('Modern Indian History') || []) {
  const n = extractNum(it.name, /(?:lecture|lec)\s*[-:.]?\s*(\d+)\b/i);
  if (n && !histHandoutByNum.has(n)) histHandoutByNum.set(n, it);
}

function toAttachmentCard(r) {
  return {
    id: r.id || `SAR-${(r.name || '').slice(0, 12)}`,
    title: r.name,
    unit: r.unit,
    kind: r.kind,
    offlineUrl: r.offlinePdf || '',
    portalUrl: r.url || (r.attachments && r.attachments[0]) || '',
    pageCount: ocrByKey.get(normalizeUrlKey(r.url || (r.attachments && r.attachments[0]) || ''))?.pageCount || 0,
    sizeMB: Number((((ocrByKey.get(normalizeUrlKey(r.url || (r.attachments && r.attachments[0]) || ''))?.sizeBytes) || 0) / 1048576).toFixed(2)),
    coreSummary: r._insights?.coreSummary || `${r.name} (${r.subject} — ${r.unit}).`,
    keyConcepts: r._insights?.keyConcepts || [],
    prelimsFacts: r._insights?.prelimsFacts || [],
    mainsApplications: r._insights?.mainsApplications || [],
  };
}

let alignedLectureCount = 0;
const subjLecturesMap = new Map();
for (const item of sarrthi.items) {
  if (item.kind !== 'Lecture') continue;
  if (!subjLecturesMap.has(item.subject)) subjLecturesMap.set(item.subject, []);
  subjLecturesMap.get(item.subject).push(item);
}

// Chronological index per subject (preserve file order or sequenceOrder)
for (const [subj, lecs] of subjLecturesMap.entries()) {
  const pool = bySubjectPool.get(subj) || [];
  const objPool = objTestsBySubject.get(subj) || [];
  const totalLecs = lecs.length;

  lecs.forEach((lec, lecIdx) => {
    const seq = lecIdx + 1;
    const directNotes = [];
    const seenUrls = new Set();
    const pushNote = (r) => {
      const k = r.offlinePdf || r.name;
      if (!seenUrls.has(k)) {
        seenUrls.add(k);
        directNotes.push(r);
      }
    };

    let semanticContext = `${lec.name} ${lec.unit} ${lec.canonicalSubject || ''} `;
    let lecNum = extractNum(lec.name, /(?:lecture|class)\s*[-:]?\s*(\d+)/i) || seq;

    // --- SUBJECT-SPECIFIC EXACT TRANSCRIPT / HANDOUT / UNIT ALIGNMENT ---
    let ecoBand = null;
    let histChNums = new Set();
    if (subj === 'Indian Economy') {
      const h = ecoHandoutByNum.get(lecNum) || ecoHandoutByNum.get(seq);
      if (h) {
        pushNote(h);
        semanticContext += ` ${h.name} ${h._ocrText || ''} `;
      }
      ecoBand = ECONOMY_SYLLABUS_BANDS.find((b) => lecNum <= b.maxSeq) || ECONOMY_SYLLABUS_BANDS[ECONOMY_SYLLABUS_BANDS.length - 1];
      semanticContext += ` ${ecoBand.keywords.join(' ')} `;
      for (const p of pool.filter((r) => !/handout|assignment|pyq/i.test(r.kind) && ecoBand.noteMatch.test(r.name)).slice(0, 3)) {
        pushNote(p);
        semanticContext += ` ${p.name} ${(p._ocrText || '').slice(0, 1500)} `;
      }
    } else if (subj === 'Modern Indian History') {
      const h = histHandoutByNum.get(lecNum) || histHandoutByNum.get(seq);
      if (h) {
        pushNote(h);
        semanticContext += ` ${h.name} ${h._ocrText || ''} `;
        // Extract CHAPTER numbers mentioned in handout title or OCR P1 header!
        const combinedTitleOcr = `${h.name} ${(h._ocrText || '').slice(0, 1200)}`;
        for (const m of combinedTitleOcr.matchAll(/\bch(?:apter)?\s*[-:.]?\s*(\d{1,2})\b/gi)) {
          histChNums.add(parseInt(m[1], 10));
        }
        // Attach exact CH-N Lecture Notes!
        for (const cand of pool) {
          if (/assignment|handout|pyq/i.test(cand.kind)) continue;
          const cCh = extractNum(cand.name, /\bch\s*[-:.]?\s*(\d{1,2})\b/i);
          if (cCh && histChNums.has(cCh)) {
            pushNote(cand);
            semanticContext += ` ${cand.name} ${cand._ocrText || ''} `;
          }
        }
      }
    } else if (subj === 'Indian Polity') {
      // 1. Exact Lecture 1-8 / 9-16 / 17-26 Merged PDF match
      if (lecNum >= 1 && lecNum <= 8) {
        const mPdf = pool.find((p) => /lecture\s*1\s*-\s*8/i.test(p.name));
        if (mPdf) {
          pushNote(mPdf);
          semanticContext += ` ${mPdf._ocrText || ''} `;
        }
      } else if (lecNum >= 9 && lecNum <= 16) {
        const mPdf = pool.find((p) => /lecture\s*9\s*-\s*16/i.test(p.name));
        if (mPdf) {
          pushNote(mPdf);
          semanticContext += ` ${mPdf._ocrText || ''} `;
        }
      } else if (lecNum >= 17 && lecNum <= 26) {
        const mPdf = pool.find((p) => /lecture\s*17\s*-\s*26/i.test(p.name));
        if (mPdf) {
          pushNote(mPdf);
          semanticContext += ` ${mPdf._ocrText || ''} `;
        }
      }
      // 2. Match exact curriculum band for this Polity lecture
      const band = POLITY_SYLLABUS_BANDS.find((b) => lecNum <= b.maxSeq) || POLITY_SYLLABUS_BANDS[POLITY_SYLLABUS_BANDS.length - 1];
      semanticContext += ` ${band.keywords.join(' ')} `;
      const bandNotes = pool.filter((p) =>
        p.kind === 'Class Notes PDF' && band.noteMatch.test(p.name)
      );
      // Narrow inside band by sub-slice of seq so L1-3 doesn't grab all 6 notes if >3
      const subPerSlice = 3;
      const bandStart = POLITY_SYLLABUS_BANDS.indexOf(band) === 0 ? 1 : (POLITY_SYLLABUS_BANDS[POLITY_SYLLABUS_BANDS.indexOf(band) - 1].maxSeq + 1);
      const bandSpan = Math.max(1, (band.maxSeq === 999 ? totalLecs : band.maxSeq) - bandStart + 1);
      const relPos = (lecNum - bandStart) / bandSpan;
      if (bandNotes.length <= 3) {
        bandNotes.forEach(pushNote);
      } else {
        const centerIdx = Math.min(bandNotes.length - 1, Math.floor(relPos * bandNotes.length));
        for (let off = -1; off <= 1; off++) {
          const pick = bandNotes[centerIdx + off];
          if (pick) pushNote(pick);
        }
      }
    }

    // Score remaining Class Notes / PPTs in this subject using TF-IDF + unit/date matching
    const queryTf = buildTfMap(tokenize(semanticContext));
    const dateToken = (lec.date || '').replace(/\s+202\d/, '').toLowerCase(); // e.g. "2 oct", "19 aug"
    const unitFirstWord = tokenize(lec.unit || '')[0] || '';

    const noteCandidates = pool.filter((r) => {
      if (seenUrls.has(r.offlinePdf || r.name)) return false;
      if (/assignment|pyq/i.test(r.kind)) return false;
      if (/class\s*-\s*\d+\s*-\s*handout|(?:lecture|lec)\s*[-:.]?\s*\d+\b|merged\s+pdf/i.test(r.name)) return false;
      if (subj === 'Indian Polity') {
        const band = POLITY_SYLLABUS_BANDS.find((b) => lecNum <= b.maxSeq) || POLITY_SYLLABUS_BANDS[POLITY_SYLLABUS_BANDS.length - 1];
        if (!band.noteMatch.test(r.name)) return false;
      }
      if (subj === 'Indian Economy' && ecoBand) {
        if (!ecoBand.noteMatch.test(r.name)) return false;
      }
      if (subj === 'Modern Indian History') {
        const rCh = extractNum(r.name, /\bch\s*[-:.]?\s*(\d{1,2})\b/i);
        if (rCh && histChNums.size && !histChNums.has(rCh)) return false;
      }
      // Strict unit/sub-subject guard for MMP+ multi-subject batches
      if (subj === 'MMP Plus - GS 2' || subj === 'MMP Plus - GS 3') {
        const rLow = `${r.unit} ${r.name}`.toLowerCase();
        const lUnit = (lec.unit || '').toLowerCase();
        if (lUnit.includes('governance') && !/governance|rti|lokpal|citizen/.test(rLow)) return false;
        if (lUnit.includes('international') && !/international|ir\b/.test(rLow)) return false;
        if (lUnit.includes('social justice') && !/social justice|education|vulnerable/.test(rLow)) return false;
        if (lUnit.includes('polity') && !/polity|judiciary|local self|executive|dpsp|fundamental|union/.test(rLow)) return false;
        if (lUnit.includes('internal security') && !/security|extremism|border|cyber|money laundering|terrorism/.test(rLow)) return false;
        if (lUnit.includes('agriculture') && !/agriculture/.test(rLow)) return false;
        if (lUnit.includes('disaster') && !/disaster|dm\b|ndma/.test(rLow)) return false;
        if (lUnit.includes('environment') && !/environment/.test(rLow)) return false;
        if (lUnit.includes('science') && !/science/.test(rLow)) return false;
        if (lUnit.includes('economy') && !/economy/.test(rLow)) return false;
      }
      return true;
    });

    const scoredNotes = noteCandidates.map((r) => {
      const rTf = itemTfMap.get(r.offlinePdf || r.name) || new Map();
      let score = computeCosine(queryTf, rTf, idfMap);
      const rLow = `${r.name} ${r.unit}`.toLowerCase();
      if (dateToken && rLow.includes(dateToken)) score += 0.45;
      const rNum = extractNum(r.name, /\b(?:notes|ppt|class|session|lecture)\s*[-:]?\s*(\d+)/i);
      if (lecNum && rNum && lecNum === rNum) score += 0.35;
      if (unitFirstWord && rLow.includes(unitFirstWord)) score += 0.1;
      return { r, score };
    }).sort((a, b) => b.score - a.score);

    const maxExtra = subj === 'Indian Polity' ? 1 : (subj === 'Indian Economy' || subj === 'Modern Indian History' ? 2 : 3);
    let addedExtra = 0;
    for (const { r, score } of scoredNotes) {
      if (directNotes.length >= 4 || addedExtra >= maxExtra) break;
      if (score >= 0.08 || (directNotes.length === 0 && addedExtra === 0 && score >= 0.02)) {
        pushNote(r);
        semanticContext += ` ${r.name} ${(r._ocrText || '').slice(0, 2000)} `;
        addedExtra++;
      }
    }

    // Recompute full semantic TF vector from Lecture + ALL matched classNotes OCR text!
    const fullLectureTf = buildTfMap(tokenize(semanticContext));

    // Update lecture's microTopicId strictly from the enriched semanticContext if Polity or Economy
    if (subj === 'Indian Polity') {
      for (const rule of POLITY_SYLLABUS_BANDS) {
        if (lecNum <= rule.maxSeq) {
          const mtRule = POLITY_TOPIC_RULES.find((pr) => pr.regex.test(rule.keywords.join(' ')));
          if (mtRule) {
            lec.microTopicId = mtRule.mt;
            lec.microTopicTitle = mtMetaMap.get(mtRule.mt)?.title || lec.microTopicTitle;
          }
          break;
        }
      }
    } else if (subj === 'Indian Economy' && directNotes.length) {
      const combined = `${semanticContext.slice(0, 1800)}`;
      for (const rule of ECO_TOPIC_RULES) {
        if (rule.regex.test(combined)) {
          lec.microTopicId = rule.mt;
          lec.microTopicTitle = mtMetaMap.get(rule.mt)?.title || lec.microTopicTitle;
          break;
        }
      }
    }

    // --- MATCH REFERENCE BOOK CHAPTERS BY TRUE TF-IDF SIMILARITY ---
    const validBookSubjects = new Set();
    if (/polity|governance/i.test(subj + lec.unit)) {
      validBookSubjects.add('Indian Polity');
      validBookSubjects.add('Post-Independence & Polity');
    } else if (/economy|agriculture/i.test(subj + lec.unit)) {
      validBookSubjects.add('Indian Economy');
      if (/agriculture/i.test(lec.unit)) validBookSubjects.add('Geography');
    } else if (/modern indian history/i.test(subj)) {
      validBookSubjects.add('Modern Indian History');
      validBookSubjects.add('Ancient History');
      validBookSubjects.add('Medieval History');
    } else if (/gs 1/i.test(subj)) {
      validBookSubjects.add('Indian Society');
      validBookSubjects.add('World History');
      validBookSubjects.add('Geography');
      validBookSubjects.add('Modern Indian History');
    } else if (/gs 2/i.test(subj)) {
      validBookSubjects.add('Indian Polity');
      validBookSubjects.add('International Relations');
      validBookSubjects.add('Indian Society');
    } else if (/gs 3/i.test(subj + lec.unit)) {
      validBookSubjects.add('Indian Economy');
      validBookSubjects.add('Environment & Ecology');
      validBookSubjects.add('Science & Technology');
      validBookSubjects.add('Indian Polity');
    }

    const scoredRefs = [];
    for (const ch of extractedChapters) {
      const rTf = refTfMap.get(ch.id);
      if (!rTf) continue;
      let score = computeCosine(fullLectureTf, rTf, idfMap);
      if (validBookSubjects.size && validBookSubjects.has(ch.subject)) {
        score += 0.12;
      } else if (validBookSubjects.size && !validBookSubjects.has(ch.subject)) {
        score -= 0.08;
      }
      if (subj === 'Indian Polity') {
        const band = POLITY_SYLLABUS_BANDS.find((b) => lecNum <= b.maxSeq);
        if (band && band.refHint.test(`${ch.title} ${ch.bookTitle}`)) score += 0.22;
        else if (band && /parliament|supreme court|panchayat|election/.test(ch.title.toLowerCase()) && lecNum <= 22) score -= 0.14;
      } else if (subj === 'Indian Economy' && ecoBand) {
        if (ecoBand.refHint.test(`${ch.title} ${ch.bookTitle}`)) score += 0.22;
      }
      if (score > 0.09) scoredRefs.push({ ch, score });
    }
    scoredRefs.sort((a, b) => b.score - a.score);

    // Ensure book diversity among top 4-5 (Laxmikanth/Spectrum/Vivek/Shankar + PW Udaan + NCERT)
    const chosenRefs = [];
    const perBookCount = new Map();
    for (const { ch } of scoredRefs) {
      const cnt = perBookCount.get(ch.bookId) || 0;
      if (cnt >= 2) continue;
      chosenRefs.push(ch.id);
      perBookCount.set(ch.bookId, cnt + 1);
      if (chosenRefs.length >= 5) break;
    }

    // --- MATCH EXACT ASSIGNMENTS, OBJECTIVE TESTS & PYQ SHEETS ---
    const matchedTests = [];
    const seenT = new Set();
    const pushTest = (t, kindOverride = null) => {
      const k = t.offlinePdf || t.name;
      if (!seenT.has(k)) {
        seenT.add(k);
        matchedTests.push({
          id: t.id || `TST-${k.slice(0, 12)}`,
          title: t.name,
          kind: kindOverride || t.kind,
          offlineUrl: t.offlinePdf || '',
          portalUrl: t.url || (t.attachments && t.attachments[0]) || '',
          coreSummary: t._insights?.coreSummary || `${t.name} — Practice assignment & solutions aligned to this lecture.`,
        });
      }
    };

    // Match English Assignment PDFs + Objective Tests (English only, skip duplicates in Hindi unless none)
    const testPool = pool.filter((r) => /assignment|pyq/i.test(r.kind) && !/^hindi/i.test(r.name));
    // First for Modern History: match CH-N PYQs directly!
    if (subj === 'Modern Indian History') {
      const h = histHandoutByNum.get(lecNum) || histHandoutByNum.get(seq);
      const chNums = new Set();
      if (h) {
        const combinedTitleOcr = `${h.name} ${(h._ocrText || '').slice(0, 1200)}`;
        for (const m of combinedTitleOcr.matchAll(/\bch(?:apter)?\s*[-:.]?\s*(\d{1,2})\b/gi)) {
          chNums.add(parseInt(m[1], 10));
        }
      }
      for (const t of testPool) {
        if (/pyq/i.test(t.kind)) {
          const tCh = extractNum(t.name, /\bch\s*[-:.]?\s*(\d{1,2})\b/i);
          if (tCh && chNums.has(tCh)) pushTest(t);
        }
      }
    }

    const scoredTests = testPool
      .filter((t) => !/pyq/i.test(t.kind) || subj !== 'Modern Indian History')
      .map((t) => {
        const tTf = itemTfMap.get(t.offlinePdf || t.name) || new Map();
        let score = computeCosine(fullLectureTf, tTf, idfMap);
        // Chronological alignment for Assignment 1..N across the lectures
        const aNum = extractNum(t.name, /assignment\s*[-:]?\s*(\d+)/i);
        if (aNum) {
          const totalAssigns = subj === 'Indian Economy' ? 10 : (subj === 'Indian Polity' ? 7 : 5);
          const expectedBucket = Math.ceil((seq / Math.max(1, totalLecs)) * totalAssigns);
          if (aNum === expectedBucket) score += 0.28;
          else if (Math.abs(aNum - expectedBucket) === 1) score += 0.08;
        }
        return { t, score, aNum };
      })
      .sort((a, b) => b.score - a.score);

    for (const { t, score } of scoredTests) {
      if (matchedTests.length >= 3) break;
      if (score >= 0.14) pushTest(t);
    }
    // Also include English Objective Test matching the top assignment number!
    const topAssignNum = matchedTests.map((t) => extractNum(t.title, /assignment\s*[-:]?\s*(\d+)/i)).find(Boolean);
    if (topAssignNum) {
      const objMatch = objPool.find((o) => !/^hindi/i.test(o.name) && extractNum(o.name, /assignment\s*[-:]?\s*(\d+)/i) === topAssignNum);
      if (objMatch) pushTest(objMatch, objMatch.kind);
    }

    // --- MATCH TOPPER VALUE ADDITIONS (RANK 1-10 + MGP COPIES) ---
    const topperValueAdditions = pickTopperValueAdditions(semanticContext, fullLectureTf, `${subj} ${lec.unit}`, 3);

    // --- MATCH VIVEK SINGH MCQs BY TF-IDF (for Economy) ---
    let matchingVivekMcqIds = [];
    if (/economy/i.test(subj + lec.unit)) {
      const vsScored = vivekMcqs.map((q) => {
        const qTf = buildTfMap(tokenize(`${q.chapter} ${q.question} ${q.explanation || ''}`));
        return { id: q.id, s: computeCosine(fullLectureTf, qTf, idfMap) };
      }).sort((a, b) => b.s - a.s);
      matchingVivekMcqIds = vsScored.slice(0, 15).filter((x) => x.s > 0.05).map((x) => x.id);
    }

    // --- ANNOTATION / TRANSCRIPT SUMMARY ---
    const isReadableText = (txt = '') => {
      const s = String(txt).replace(/\[P\d+\]/g, ' ').trim();
      if (s.length < 80 || /\uFFFD/.test(s)) return false;
      const alphaWords = s.match(/\b[A-Za-z]{3,}\b/g) || [];
      return alphaWords.length >= 10;
    };
    const primaryOcr = directNotes.find((n) => !/merged\s+pdf/i.test(n.name) && isReadableText(n._ocrText))?._ocrText
      || directNotes.find((n) => isReadableText(n._ocrText))?._ocrText
      || '';
    const cleanedSents = extractSentences(primaryOcr).filter((s) => !/^\d+(\.\d+)?\s+[a-z].{0,40}$/i.test(s) && s.split(/\s+/).length >= 6);
    const annotationSummary = cleanedSents.length
      ? cleanedSents.slice(0, 2).join(' ').slice(0, 240)
      : primaryOcr.replace(/\[P\d+\]/g, ' ').replace(/\.{3,}/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220);

    lec.classNotes = directNotes.map(toAttachmentCard);
    lec.matchingTests = matchedTests;
    lec.matchingRefChapterIds = chosenRefs;
    lec.topperValueAdditions = topperValueAdditions;
    lec.annotationSummary = annotationSummary;
    if (matchingVivekMcqIds.length) lec.matchingVivekMcqIds = matchingVivekMcqIds;
    alignedLectureCount++;
  });
}

// Clean temporary fields before saving sarrthi.json
for (const item of sarrthi.items) {
  delete item._ocrText;
}
const sarrthiInsightsBackup = new Map();
for (const item of sarrthi.items) {
  if (item._insights) {
    sarrthiInsightsBackup.set(item.offlinePdf || item.name, item._insights);
    delete item._insights;
  }
}
sarrthi.generatedAt = new Date().toISOString();
sarrthi.alignmentEngine = 'Vision-OCR Handout/Annotation + TF-IDF Semantic & Rank 1-10 Topper Alignment v2';
fs.writeFileSync(path.join(ROOT, 'src/data/sarrthi.json'), JSON.stringify(sarrthi, null, 2));
console.log(`Aligned ${alignedLectureCount} lectures in src/data/sarrthi.json.`);

// ============================================================================
// 5. Enrich Topic Discussions (Open Telegram + Topper Value Notes + Resources)
// ============================================================================
for (const td of topicDiscussions.topics || []) {
  const tdQuery = `${td.subject} ${td.title} ${(td.subPoints || []).join(' ')} ${(td.bookChapters || []).join(' ')}`;
  const tdTf = buildTfMap(tokenize(tdQuery));

  // Refresh topperValueNotes from newly downloaded Rank 1-10 PDFs
  td.topperValueNotes = pickTopperValueAdditions(tdQuery, tdTf, td.subject, 4);

  // Merge top matching scraped Telegram posts with existing curated ones
  const tgMatched = [];
  for (const post of telegramPosts) {
    const pTf = buildTfMap(tokenize(`${post.docTitle} ${post.text}`));
    const sim = computeCosine(tdTf, pTf, idfMap);
    if (sim >= 0.08) {
      tgMatched.push({
        channel: post.channel,
        author: post.author || 'UPSC Topper Channel',
        postUrl: post.postUrl,
        date: post.date || '2026',
        docTitle: post.docTitle || 'Topper Strategy & Value-Add',
        text: post.text.slice(0, 340),
        links: (post.links || []).slice(0, 3),
        sim,
      });
    }
  }
  tgMatched.sort((a, b) => b.sim - a.sim);
  const existingTg = (td.topperTelegramNotes || []).filter((x) => !x.postUrl);
  td.topperTelegramNotes = [...tgMatched.slice(0, 3).map(({ sim, ...rest }) => rest), ...existingTg].slice(0, 6);

  // Refresh alignedLectures inside topic_discussions from updated sarrthi.json
  const matchingLecs = sarrthi.items.filter((x) => x.kind === 'Lecture' && x.microTopicId === td.id);
  if (matchingLecs.length) {
    td.alignedLectures = matchingLecs.slice(0, 12).map((l) => ({
      name: l.name,
      subject: l.subject,
      unit: l.unit,
      duration: l.duration,
      date: l.date,
      url: l.url,
      annotationSummary: l.annotationSummary || '',
      classNotes: l.classNotes || [],
      topperValueAdditions: l.topperValueAdditions || [],
    }));
  }
}
topicDiscussions.generatedAt = new Date().toISOString();
fs.writeFileSync(path.join(ROOT, 'src/data/topic_discussions.json'), JSON.stringify(topicDiscussions, null, 2));
console.log('Updated src/data/topic_discussions.json with Topper Value Notes & scraped Telegram posts.');

// ============================================================================
// 6. Comprehensively Upgrade History Optional Hub (src/data/history_optional.json)
// ============================================================================
const downloadedHistNotes = histOptTopperDocs.map((t) => {
  const ins = buildStructuredInsights(`${t.title} ${t.period} ${t.text}`, t.title);
  return {
    id: t.id,
    title: t.title,
    filename: t.filename,
    topper: t.topper,
    period: t.period,
    offlineUrl: t.offlineUrl,
    remoteUrl: t.remoteUrl || '',
    pageCount: t.pageCount,
    sizeMB: t.sizeMB,
    ...ins,
  };
});

const CORE_MAP_SITES = [
  { period: 'Prehistory & IVC', state: 'Rajasthan', site: 'Kalibangan', significance: 'Early Harappan ploughed field, fire altars, mud-brick fortifications, cylindrical Mesopotamian seal.' },
  { period: 'Prehistory & IVC', state: 'Gujarat', site: 'Dholavira (Kutch)', significance: 'UNESCO World Heritage site; 3-tier town planning (Citadel, Middle Town, Lower Town), rock-cut reservoirs & 10-sign inscription.' },
  { period: 'Prehistory & IVC', state: 'Gujarat', site: 'Lothal', significance: 'Tidal dockyard connected to Sabarmati-Bhogavo, bead-making factory, Persian Gulf button seal.' },
  { period: 'Prehistory & IVC', state: 'Haryana', site: 'Rakhigarhi', significance: 'Largest Mature Harappan metropolis; R1b/ancestral DNA studies, cemetery, terracotta drains.' },
  { period: 'Prehistory & IVC', state: 'Madhya Pradesh', site: 'Bhimbetka', significance: 'Lower Palaeolithic to Mesolithic rock-art continuity; UNESCO site with hunting, dancing & communal scenes.' },
  { period: 'Prehistory & IVC', state: 'Kashmir', site: 'Burzahom', significance: 'Neolithic pit-dwellings, dog-human burials, ochre-painted hunting slab, transition to Megalithic menhirs.' },
  { period: 'Prehistory & IVC', state: 'Maharashtra', site: 'Inamgaon / Jorwe', significance: 'Chalcolithic peasant chiefdom site; rectangular mud houses, urn burials, irrigation embankment.' },
  { period: 'Prehistory & IVC', state: 'Uttar Pradesh', site: 'Koldihwa / Lahuradewa', significance: 'Earliest Neolithic wild & domesticated rice cultivation evidence in the Vindhyan-Middle Ganga plain.' },
  { period: 'Vedic, Mahajanapada & Mauryan', state: 'Uttar Pradesh', site: 'Atranjikhera', significance: 'OCP, Black-and-Red Ware, Painted Grey Ware (PGW) early iron-smelting furnaces & NBPW urbanization sequence.' },
  { period: 'Vedic, Mahajanapada & Mauryan', state: 'Bihar', site: 'Rajagriha (Rajgir)', significance: 'First capital of Magadha; cyclopean stone walls, First Buddhist Council venue, Bimbisara & Ajatashatru.' },
  { period: 'Vedic, Mahajanapada & Mauryan', state: 'Odisha', site: 'Dhauli & Jaugada', significance: 'Ashokan Separate Kalinga Edicts (I & II) proclaiming "All men are my children" + Dhauli rock-cut elephant.' },
  { period: 'Vedic, Mahajanapada & Mauryan', state: 'Karnataka', site: 'Maski', significance: 'Ashokan Minor Rock Edict I first naming personal title "Devanampiya Asoka".' },
  { period: 'Vedic, Mahajanapada & Mauryan', state: 'Gujarat', site: 'Girnar (Junagadh)', significance: 'Palimpsest epigraph carrying Ashoka MRE I-XIV, Rudradaman I Sanskrit Junagadh inscription & Skandagupta.' },
  { period: 'Vedic, Mahajanapada & Mauryan', state: 'Uttar Pradesh', site: 'Kausambi', significance: 'Capital of Vatsa Mahajanapada; Ghositarama monastery, Queen Karuvaki Ashokan Pillar Edict, Syenachiti brick altar.' },
  { period: 'Post-Mauryan & Trade', state: 'Puducherry / TN', site: 'Arikamedu (Poduke)', significance: 'Indo-Roman coastal emporium; Arretine pottery, Roman amphorae, rouletted ware & bead workshops.' },
  { period: 'Post-Mauryan & Trade', state: 'Andhra Pradesh', site: 'Nagarjunakonda', significance: 'Ikshvaku capital; Buddhist Mahachaityas, Sanskrit inscriptions, Roman coins & amphitheatre.' },
  { period: 'Post-Mauryan & Trade', state: 'Maharashtra', site: 'Nasik (Pandavleni)', significance: 'Satavahana Gautami Balasri & Ushavadata cave inscriptions detailing land grants & merchant guilds (shrenis).' },
  { period: 'Post-Mauryan & Trade', state: 'Mathura (UP)', site: 'Mathura (Sonkh)', significance: 'Kushana imperial atelier (Red Spotted Sandstone Bodhisattva), guild prosperity & religious syncretism.' },
  { period: 'Gupta, Early Medieval & Cultural', state: 'Madhya Pradesh', site: 'Eran', significance: 'Saka-Gupta transition; Bhanugupta inscription (AD 510) providing earliest epigraphic Sati evidence.' },
  { period: 'Gupta, Early Medieval & Cultural', state: 'Bihar', site: 'Nalanda Mahavihara', significance: 'Kumaragupta I foundation; transnational monastic university attested by Xuanzang, Yijing & Pala copperplates.' },
  { period: 'Gupta, Early Medieval & Cultural', state: 'Karnataka', site: 'Aihole & Pattadakal', significance: 'Chalukya architectural cradle; Meguti temple (Ravikirti Prasasti) & UNESCO Dravida-Nagara fusion.' },
  { period: 'Gupta, Early Medieval & Cultural', state: 'Tamil Nadu', site: 'Uttaramerur', significance: 'Parantaka Chola I inscriptions codifying Sabhas, kudavolai ballot election & village committee qualifications.' },
  { period: 'Gupta, Early Medieval & Cultural', state: 'Madhya Pradesh', site: 'Khajuraho', significance: 'Chandella Nagara-style Panchayatan temples (Kandariya Mahadeva) depicting courtly & tantric synthesis.' },
  { period: 'Gupta, Early Medieval & Cultural', state: 'Maharashtra', site: 'Ellora', significance: 'Rashtrakuta rock-cut Kailasanatha monolith (Krishna I) + coexisting Buddhist, Brahmanical & Jain caves.' },
];

const ssByPeriod = {
  ancient: selfStudyTopics.filter((s) => /ancient/i.test(s.period)),
  medieval: selfStudyTopics.filter((s) => /medieval/i.test(s.period)),
  modern: selfStudyTopics.filter((s) => /modern/i.test(s.period)),
  world: selfStudyTopics.filter((s) => /world/i.test(s.period)),
  maps: selfStudyTopics.filter((s) => /map/i.test(s.period)),
};

const enrichedModules = (historyOptional.modules || []).map((mod) => {
  const idLow = `${mod.id} ${mod.title}`.toLowerCase();
  const isAnc = idLow.includes('anc');
  const isMed = idLow.includes('med');
  const isMod = idLow.includes('mod');
  const isWld = idLow.includes('wld') || idLow.includes('world');

  const modNotes = downloadedHistNotes.filter((n) => {
    const p = `${n.period} ${n.title}`.toLowerCase();
    if (isAnc && /ancient|paper 1|evaluated/.test(p)) return true;
    if (isMed && /medieval|paper 1|xfactor|evaluated/.test(p)) return true;
    if (isMod && /modern|paper 2|nausheen/.test(p)) return true;
    if (isWld && /world|paper 2|nausheen/.test(p)) return true;
    return false;
  });

  const modSelfStudy = isAnc ? ssByPeriod.ancient : isMed ? ssByPeriod.medieval : isMod ? ssByPeriod.modern : ssByPeriod.world;
  const modValueAdditions = modNotes.slice(0, 6).map((n) => ({
    topper: n.topper,
    sourceTitle: n.title,
    offlineUrl: n.offlineUrl,
    remoteUrl: n.remoteUrl,
    pointer: (n.mainsApplications?.[0] || n.prelimsFacts?.[0] || n.coreSummary || '').slice(0, 260),
  }));

  return {
    ...mod,
    topperNotes: modNotes,
    valueAdditions: modValueAdditions,
    selfStudyTopics: modSelfStudy,
  };
});

// Merge scraped Telegram posts relevant to History / Optional / GS-1
const histTelegramPosts = telegramPosts
  .filter((p) => /history|optional|ancient|medieval|modern|world|art|culture|shruti|spectrum|ncert|map|historiography/i.test(`${p.docTitle} ${p.text}`))
  .slice(0, 12);

const existingHistTg = (historyOptional.telegramNotes || []).filter((t) => t.docTitle || t.note);
const mergedHistTg = [...histTelegramPosts, ...existingHistTg];

const upgradedHistoryOpt = {
  ...historyOptional,
  generatedAt: new Date().toISOString(),
  modules: enrichedModules,
  downloadedTopperNotes: downloadedHistNotes,
  selfStudyHistoryNotes: ssByPeriod,
  selfStudyTopics,
  mapSites: CORE_MAP_SITES,
  telegramNotes: mergedHistTg,
  channelAccessNote: 'Includes scraped posts from public Telegram web previews (@akanshdhullofficial, @shaktidubey_1, @Ramshinde705, @upsc_toppers_notes, @upscwithease, @forumiasofficial, @visioniasofficial) plus 20 newly downloaded History Optional topper notebooks (Shruti Sharma AIR 1, Nausheen AIR 9, Surabhi Yadav AIR 14, Deeksha Chourasiya AIR 44, CivilsDaily X-Factor) & 90 SelfStudyHistory topic briefs. Note: @csefiles1 and @ArpitaSharma disable Telegram web preview and cannot be scraped without an authenticated Telegram client.',
};
fs.writeFileSync(path.join(ROOT, 'src/data/history_optional.json'), JSON.stringify(upgradedHistoryOpt, null, 2));
console.log(`Updated src/data/history_optional.json: ${downloadedHistNotes.length} topper PDFs, ${selfStudyTopics.length} SelfStudyHistory briefs, ${CORE_MAP_SITES.length} map sites, ${mergedHistTg.length} Telegram pointers.`);

// ============================================================================
// 7. Update SQLite DB (sarrthi_resources + offline_artifacts) & offline_library.json
// ============================================================================
console.log('Updating SQLite sarrthi_resources & offline_artifacts...');
const existingSarRows = JSON.parse(
  execSync(`sqlite3 -json "${DB_PATH}" "SELECT id, title, subject, unit_folder, lecture_title, kind, pdf_url, offline_url, micro_topic_id, insights_json FROM sarrthi_resources"`, { maxBuffer: 64 * 1024 * 1024 }).toString('utf8') || '[]'
);

const sqlLines = ['BEGIN TRANSACTION;'];
const nonLecByOffline = new Map();
for (const it of nonLectureItems) {
  nonLecByOffline.set(it.offlinePdf, it);
}

for (const row of existingSarRows) {
  const matched = nonLecByOffline.get(row.offline_url);
  if (!matched) continue;
  let oldIns = {};
  try { oldIns = JSON.parse(row.insights_json || '{}'); } catch {}
  const newIns = sarrthiInsightsBackup.get(matched.offlinePdf || matched.name) || {};
  const ocrRaw = getItemOcrText(matched);
  const fullText = ocrRaw.length > (oldIns.fullText || '').length ? ocrRaw : (oldIns.fullText || oldIns.excerpt || '');
  const mergedIns = {
    ...oldIns,
    coreSummary: newIns.coreSummary || oldIns.coreSummary || '',
    keyConcepts: (newIns.keyConcepts && newIns.keyConcepts.length) ? newIns.keyConcepts : (oldIns.keyConcepts || []),
    prelimsFacts: (newIns.prelimsFacts && newIns.prelimsFacts.length) ? newIns.prelimsFacts : (oldIns.prelimsFacts || []),
    mainsApplications: (newIns.mainsApplications && newIns.mainsApplications.length) ? newIns.mainsApplications : (oldIns.mainsApplications || []),
    excerpt: newIns.excerpt || oldIns.excerpt || '',
    fullText: String(fullText).slice(0, 20000),
  };
  sqlLines.push(
    `UPDATE sarrthi_resources SET micro_topic_id = ${sqlEsc(matched.microTopicId || row.micro_topic_id)}, insights_json = ${sqlEsc(JSON.stringify(mergedIns))} WHERE id = ${sqlEsc(row.id)};`
  );
}

// Register all newly downloaded Rank 1-10 & History Optional topper PDFs in offline_artifacts
for (const tp of topperTexts) {
  const cat = tp.offlineUrl.includes('/history-optional/') ? 'history-optional' : 'toppers';
  sqlLines.push(
    `INSERT OR REPLACE INTO offline_artifacts (url, category, filename, title, paper, year, topper, size_mb, source) VALUES (${[
      sqlEsc(tp.offlineUrl),
      sqlEsc(cat),
      sqlEsc(tp.filename),
      sqlEsc(tp.title),
      sqlEsc(tp.period || tp.subject || 'GS / Optional'),
      sqlEsc('2017-2025'),
      sqlEsc(tp.topper),
      tp.sizeMB || 0,
      sqlEsc(tp.remoteUrl || 'Topper Public Archive')
    ].join(',')});`
  );
}

sqlLines.push(
  `INSERT INTO sync_logs (job_type, status, records_processed, details, ran_at) VALUES ('precision_alignment_v2', 'ok', ${alignedLectureCount}, ${sqlEsc(`Aligned ${alignedLectureCount} lectures via Vision-OCR TF-IDF; added ${topperTexts.length} topper sources & ${selfStudyTopics.length} SelfStudyHistory briefs`)}, ${sqlEsc(new Date().toISOString())});`
);
sqlLines.push('COMMIT;');
fs.writeFileSync('/tmp/precision_align_db.sql', sqlLines.join('\n'));
execSync(`sqlite3 "${DB_PATH}" < /tmp/precision_align_db.sql`, { stdio: 'inherit' });
console.log('SQLite updated successfully.');

// Rebuild src/data/offline_library.json cleanly
const OFFLINE_ROOT = path.join(ROOT, 'offline-library');
const CATS = ['toppers', 'upsc-papers', 'ncert', 'history-optional', 'ie-digital-plus', 'sarrthi', 'reference'];
const offRes = { updatedAt: new Date().toISOString(), counts: {}, items: [] };
function walkOffline(cat, dirPath, relPrefix = '') {
  if (!fs.existsSync(dirPath)) return;
  for (const ent of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue;
    const full = path.join(dirPath, ent.name);
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      walkOffline(cat, full, rel);
    } else if (ent.isFile()) {
      const stat = fs.statSync(full);
      if (stat.size < 200) continue;
      offRes.counts[cat] = (offRes.counts[cat] || 0) + 1;
      offRes.items.push({
        category: cat,
        filename: ent.name,
        relativePath: rel,
        sizeMB: Number((stat.size / (1024 * 1024)).toFixed(2)),
        url: `/offline-library/${cat}/${rel}`,
      });
    }
  }
}
for (const c of CATS) {
  offRes.counts[c] = 0;
  walkOffline(c, path.join(OFFLINE_ROOT, c));
}
offRes.totalFiles = offRes.items.length;
fs.writeFileSync(path.join(ROOT, 'src/data/offline_library.json'), JSON.stringify(offRes, null, 2));
console.log('Updated offline_library.json:', offRes.counts, 'total:', offRes.totalFiles);
