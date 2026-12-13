import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const DB_PATH = path.join(ROOT, 'db', 'upsc_chakra.db');
const DATA_DIR = path.join(ROOT, 'src', 'data');

const chaptersRaw = JSON.parse(fs.readFileSync('/tmp/extracted_chapters.json', 'utf8'));
const syllabus = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'syllabus.json'), 'utf8'));
const vivekOcr = JSON.parse(fs.readFileSync('/tmp/vivek_singh_ocr.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('/tmp/reference_manifest.json', 'utf8'));

// Rich keyword routing rules per microTopicId so each chapter maps accurately!
const TOPIC_KEYWORDS = {
  'PRE-POL-01': ['historical background', '1773', '1858', '1919', '1935', 'constituent assembly', 'preamble', 'salient features', 'citizenship', 'fundamental rights', 'article 14', 'article 19', 'article 21', 'article 32', 'writs', 'dpsp', 'directive principles', 'fundamental duties', '51a', 'amendment', '368', 'basic structure', 'kesavananda'],
  'PRE-POL-02': ['president', 'vice-president', 'governor', 'prime minister', 'chief minister', 'council of ministers', 'parliament', 'lok sabha', 'rajya sabha', 'money bill', 'state legislature', 'supreme court', 'high court', 'judicial review', 'judicial activism', 'pil', 'subordinate courts', 'tribunals', 'parliamentary committees', 'cabinet committees'],
  'PRE-POL-03': ['federal', 'centre-state', 'inter-state', 'emergency', 'article 352', '356', 'panchayat', 'municipalit', '73rd', '74th', 'co-operative', 'scheduled and tribal', '5th schedule', '6th schedule', 'election commission', 'cag', 'upsc', 'finance commission', 'gst council', 'attorney general', 'niti aayog', 'lokpal', 'cvc', 'cbi', 'nhrc', 'anti-defection', 'rpa'],
  'PRE-ECO-01': ['national income', 'gdp', 'gnp', 'gva', 'cpi', 'wpi', 'money', 'banking', 'rbi', 'monetary policy', 'mpc', 'repo', 'crr', 'slr', 'inflation', 'npa', 'priority sector', 'money multiplier', 'open market', 'macroeconomics', 'microeconomics', 'demand', 'supply', 'consumer behaviour', 'production and costs'],
  'PRE-ECO-02': ['budget', 'fiscal policy', 'taxation', 'gst', 'frbm', 'public debt', 'balance of payments', 'bop', 'forex', 'exchange rate', 'neer', 'reer', 'wto', 'imf', 'world bank', 'financial market', 'money market', 'capital market', 'sebi', 'g-sec', 'derivatives', 'fdi', 'fpi', 'open economy'],
  'PRE-ECO-03': ['inclusive growth', 'poverty', 'unemployment', 'plfs', 'human capital', 'skilling', 'five-year plan', 'lpg', '1991', 'agriculture', 'msp', 'subsidy', 'food security', 'pds', 'irrigation', 'fertilizer', 'industry', 'msme', 'pli', 'infrastructure', 'rural development', 'palampur'],
  'PRE-HIS-01': ['prehistoric', 'stone age', 'palaeolithic', 'neolithic', 'chalcolithic', 'indus valley', 'harappa', 'mohenjodaro', 'vedic', 'rig veda', 'buddhism', 'jainism', 'magadha', 'mahajanapada', 'mauryan', 'ashoka', 'satavahana', 'gupta', 'harshavardhana', 'sangam', 'chalukya', 'pallava', 'temple architecture', 'sculpture', 'rock painting', 'bronze', 'philosophy', 'shad-darshana', 'indus'],
  'PRE-HIS-02': ['early medieval', 'pala', 'pratihara', 'rashtrakuta', 'chola', 'delhi sultanate', 'slave', 'khalji', 'tughlaq', 'lodi', 'bahamani', 'vijayanagara', 'mughal', 'babur', 'akbar', 'sher shah', 'aurangzeb', 'maratha', 'shivaji', 'peshwa', 'bhakti', 'sufi', 'travellers', 'al-biruni', 'ibn battuta', 'bernier'],
  'PRE-HIS-03': ['europeans', 'portuguese', 'british conquest', '1857', 'revolt', 'nationalism', 'congress', 'moderates', 'extremists', 'swadeshi', 'home rule', 'gandhi', 'rowlatt', 'non-cooperation', 'civil disobedience', 'quit india', 'subhash', 'ina', 'cabinet mission', 'socio-religious', 'tribal', 'peasant', 'drain of wealth', 'land revenue', 'education', 'press', 'governor general', 'viceroy'],
  'PRE-GEO-01': ['origin and evolution', 'solar system', 'latitude', 'longitude', 'interior of earth', 'plate tectonics', 'volcan', 'earthquake', 'geomorphic', 'landform', 'fluvial', 'glacial', 'coastal', 'atmosphere', 'heat balance', 'temperature inversion', 'pressure belt', 'jet stream', 'cyclone', 'precipitation', 'world climate', 'ocean', 'salinity', 'currents', 'tides', 'maps', 'remote sensing'],
  'PRE-GEO-02': ['india — location', 'physiography', 'himalaya', 'peninsular', 'drainage', 'ganga', 'brahmaputra', 'indus', 'monsoon', 'climate of india', 'soils', 'natural vegetation', 'mangrove', 'minerals', 'energy resources', 'manufacturing', 'transport', 'ports', 'waterways', 'population', 'census 2011', 'urbanisation', 'crops', 'land resources', 'water resources'],
  'PRE-ENV-01': ['ecology', 'ecosystem', 'food chain', 'biogeochemical', 'terrestrial', 'aquatic', 'wetland', 'ramsar', 'mangrove', 'coral', 'biodiversity', 'red data', 'iucn', 'endangered', 'species', 'invasive', 'wildlife conservation', 'project tiger', 'elephant', 'rhino', 'protected area', 'national park', 'biosphere reserve', 'hotspot', 'sacred grove'],
  'PRE-ENV-02': ['pollution', 'air pollution', 'water pollution', 'e-waste', 'plastic', 'bioremediation', 'land degradation', 'desertification', 'eia', 'environmental impact', 'climate change', 'greenhouse', 'ocean acidification', 'ozone', 'mitigation', 'carbon sink', 'unfccc', 'kyoto', 'paris', 'cop', 'redd+', 'napcc', 'wildlife protection act', 'epa 1986', 'ngt', 'cites', 'cms', 'stockholm', 'basel', 'minamata'],
  'PRE-SCI-01': ['physics', 'chemistry', 'cell biology', 'genetics', 'biotechnology', 'crispr', 'dna', 'rna', 'vaccine', 'diseases', 'amr', 'car-t', 'ict', '5g', 'quantum', 'blockchain', 'artificial intelligence', 'space', 'isro', 'orbit', 'satellite', 'missile', 'defence', 'nuclear', 'renewable', 'battery', 'fuel cell', 'nanotech'],
  'PRE-CUR-01': ['bipolarity', 'centres of power', 'south asia', 'international organisations', 'security in the contemporary', 'globalisation', 'foreign policy', 'unesco'],
  'CSAT-RC-01': ['reading comprehension', 'inference', 'message based', 'crux', 'implication', 'assumptions'],
  'CSAT-NUM-01': ['number system', 'hcf', 'lcm', 'algebra', 'average', 'percentage', 'ratio', 'profit', 'simple and compound interest'],
  'CSAT-NUM-02': ['time, speed', 'time and work', 'permutation', 'combination', 'probability', 'statistics', 'data interpretation', 'geometry', 'mensuration', 'data sufficiency', 'quantity comparison', 'index numbers', 'central tendency'],
  'CSAT-LR-01': ['logical reasoning', 'series', 'coding', 'clock', 'calendar', 'syllogism', 'distance and direction', 'ages', 'sitting arrangement', 'ranking', 'venn', 'inequalities', 'cubes', 'blood relation'],
  'GS1-ART-01': ['architecture', 'temple', 'sculpture', 'painting', 'mural', 'miniature', 'dance', 'music', 'literature', 'theatre', 'puppetry', 'handicraft', 'living art', 'unesco', 'fine arts', 'manuscript'],
  'GS1-HIS-01': ['1857', 'national movement', 'gandhi', 'freedom struggle', 'reform', 'subhash', 'partition', 'colonialism'],
  'GS1-HIS-02': ['post-independence', 'nation building', 'one-party dominance', 'world history', 'french revolution', 'russian revolution', 'nazism', 'industrialisation', 'paths to modernisation', 'three orders', 'emergency', 'regional aspirations'],
  'GS1-SOC-01': ['sociology', 'diversity', 'demographic', 'women', 'population', 'poverty', 'urbanisation', 'social institutions', 'caste', 'family', 'rural society', 'industrial society'],
  'GS1-SOC-02': ['globalisation', 'secularism', 'communalism', 'regionalism', 'marginalisation', 'social exclusion', 'social justice', 'cultural diversity', 'social movements', 'mass media'],
  'GS1-GEO-01': ['geophysical', 'earthquake', 'tsunami', 'cyclone', 'volcan', 'hazard', 'disaster', 'flood', 'drought', 'landslide', 'plate tectonics', 'monsoon'],
  'GS1-GEO-02': ['natural resources', 'minerals', 'energy', 'manufacturing', 'industrial location', 'primary activities', 'secondary activities', 'transport', 'international trade'],
  'GS2-POL-01': ['constitutional evolution', 'making of the constitution', 'salient features', 'basic structure', 'separation of powers', 'world constitutions', 'doctrines', 'landmark judgements', 'philosophy of the constitution', 'living document'],
  'GS2-POL-02': ['federalism', 'centre-state', 'inter-state', 'finance commission', 'local government', 'panchayat', 'municipalit', 'power-sharing', '73rd', '74th'],
  'GS2-POL-03': ['parliament', 'state legislature', 'executive', 'judiciary', 'supreme court', 'high court', 'election', 'rpa', 'anti-defection', 'constitutional bodies', 'statutory'],
  'GS2-GOV-01': ['governance', 'lokpal', 'cvc', 'cbi', 'information commission', 'rti', 'e-governance', 'consumer commission', 'pressure groups', 'public services', 'media'],
  'GS2-SOC-01': ['social justice', 'welfare', 'health', 'education', 'poverty', 'marginalisation', 'nchrc', 'ncsc', 'ncst', 'ncbc', 'ncw', 'minorities'],
  'GS2-IR-01': ['external relations', 'foreign policy', 'contemporary world', 'south asia', 'international organisations', 'centres of power'],
  'GS3-ECO-01': ['growth', 'budget', 'fiscal', 'frbm', 'infrastructure', 'lpg', 'investment', 'economic survey', 'inclusive growth', 'capital market', 'banking'],
  'GS3-AGR-01': ['agriculture', 'cropping', 'irrigation', 'fertilizer', 'msp', 'food security', 'pds', 'subsidy', 'land reform', 'rural development', 'zbnf', 'soil'],
  'GS3-SCI-01': ['biotechnology', 'space', 'isro', 'ict', 'quantum', 'ai', 'nanotech', 'defence', 'nuclear', 'ipr', 'energy'],
  'GS3-ENV-01': ['environment', 'pollution', 'eia', 'climate change', 'conservation', 'disaster', 'forest', 'wildlife', 'wetland', 'biodiversity'],
};

function mapChapterToTopics(ch) {
  const hay = `${ch.title} ${ch.bookTitle} ${(ch.fullText || '').slice(0, 3500)}`.toLowerCase();
  const scores = [];
  for (const mt of syllabus.microTopics) {
    let sc = (ch.defaultTopics || []).includes(mt.id) ? 3 : 0;
    const kws = TOPIC_KEYWORDS[mt.id] || [];
    for (const kw of kws) {
      if (ch.title.toLowerCase().includes(kw)) sc += 5;
      else if (hay.includes(kw)) sc += 1;
    }
    if (sc > 0) scores.push({ id: mt.id, sc });
  }
  scores.sort((a, b) => b.sc - a.sc);
  const topIds = scores.slice(0, 3).map((x) => x.id);
  if (!topIds.length) return ch.defaultTopics?.length ? ch.defaultTopics : ['PRE-POL-01'];
  return topIds;
}

function cleanText(raw) {
  return String(raw || '')
    .replace(/--- PAGE BREAK ---/g, '\n')
    .replace(/Rationalised[\s-]*2023-24/gi, '')
    .replace(/This Document is Downloaded from[^\n]*/gi, '')
    .replace(/All Rights Reserved\.[^\n]*/gi, '')
    .replace(/SHANKAR\s+I?AS ACADEMY[^\n]*/gi, '')
    .replace(/ENVIRONMENT\s*\n/g, '\n')
    .replace(/\uFFFC/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractInsights(ch) {
  const cleaned = cleanText(ch.fullText);
  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);

  // 1. Key concepts / subheadings
  const concepts = [];
  const seenC = new Set();
  for (const l of lines) {
    if (concepts.length >= 10) break;
    if (l.length < 5 || l.length > 72) continue;
    if (/^(CHAPTER|THEME|EXERCISES|GLOSSARY|APPENDIX|PW Plus|SHANKAR|SHANKAF|AS ACADEMY|TAS ACADEMY|LAS ACADEMY|ENVIRONMENT|Fig\.|Table|Box|Activity|Notes|Note:|Source|Question|Select the|Consider the|Statement|All Rights|This Document|Rationalised|^\d+$)/i.test(l)) continue;
    if (/^[●•z\-\d]/.test(l)) {
      const colonMatch = l.match(/^[●•z\-]\s*([A-Z][^:.]{3,45}):/);
      if (colonMatch) {
        const term = colonMatch[1].trim();
        const k = term.toLowerCase();
        if (!seenC.has(k) && !/\b(and|or|the|which|that|in|of|to|for|with|by)\s*$/i.test(term)) { seenC.add(k); concepts.push(term); }
      }
      continue;
    }
    const isUpperHeading = l === l.toUpperCase() && /[A-Z]{4,}/.test(l) && !/[.?!]$/.test(l) && l.split(/\s+/).length <= 7;
    const isNumHeading = /^\d+(\.\d+)+\.?\s+[A-Z]/.test(l) && l.split(/\s+/).length <= 8;
    const isTitleHeading = /^[A-Z][A-Za-z0-9\s,&()'’\-–/]+$/.test(l) && l.split(/\s+/).length >= 2 && l.split(/\s+/).length <= 6 && !/[.?!,;]$/.test(l) && !/\b(and|or|the|of|to|in|as|are|is|for|with|from|that|which|thereafter)\s*$/i.test(l);
    if (isUpperHeading || isNumHeading || isTitleHeading) {
      const cleanH = l.replace(/^\d+(\.\d+)*\.?\s*/, '').replace(/\s+/g, ' ').trim();
      const k = cleanH.toLowerCase();
      if (cleanH.length >= 4 && !seenC.has(k) && !/^(introduction|overview|conclusion|summary|references|glossary|blank|exercises|statement of objects)$/i.test(cleanH)) {
        seenC.add(k);
        concepts.push(cleanH);
      }
    }
  }

  // Merge multi-line bullets/sentences cleanly
  const prose = cleaned
    .replace(/\n(?=[a-z(,])/g, ' ')
    .replace(/[●•z]\s+/g, '\n• ')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ');

  const sentences = prose
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/^•\s*/, '').trim())
    .filter((s) => s.length >= 42 && s.length <= 260 && !/^(Fig\.|Table |Box |Activity |Exercises|Select the|Consider the following|Which of the)/i.test(s) && !/\.{4,}/.test(s));

  // 2. Core Summary (first 3-4 informative conceptual sentences)
  const coreSentences = [];
  for (const s of sentences) {
    if (coreSentences.length >= 4) break;
    if (/^\d+\./.test(s) && s.length < 60) continue;
    if (!coreSentences.some((x) => x.slice(0, 35) === s.slice(0, 35))) {
      coreSentences.push(s);
    }
  }
  const coreSummary = coreSentences.join(' ').slice(0, 620) ||
    `${ch.title} from ${ch.bookTitle} (${ch.pageCount} pages, pp. ${ch.startPage}–${ch.endPage}). Covers foundational syllabus concepts, factual definitions, and exam linkages.`;

  // 3. Prelims Facts & PYQ Callouts
  const prelimsFacts = [];
  const seenF = new Set();
  const prelimsRe = /(\[UPSC|\(UPSC|Article\s+\d+|Part\s+[IVX]+|Schedule\s+\d+|Act,?\s*\d{4}|Amendment|Constitution|Committee|Commission|Doctrine|defined as|headquartered|established in|constituted|Ramsar|IUCN|Critically Endangered|repo rate|GDP|GNP|CPI|WPI|FRBM|UNESCO|located in|tributary|latitude|century|BCE|CE|AD\b)/i;
  for (const s of sentences) {
    if (prelimsFacts.length >= 7) break;
    if (prelimsRe.test(s)) {
      const norm = s.slice(0, 45).toLowerCase();
      if (!seenF.has(norm)) {
        seenF.add(norm);
        prelimsFacts.push(s);
      }
    }
  }
  if (prelimsFacts.length < 3) {
    for (const s of sentences.slice(4, 18)) {
      if (prelimsFacts.length >= 5) break;
      const norm = s.slice(0, 45).toLowerCase();
      if (!seenF.has(norm)) {
        seenF.add(norm);
        prelimsFacts.push(s);
      }
    }
  }

  // 4. Mains / Analytical Applications
  const mainsApplications = [];
  const seenM = new Set();
  const mainsRe = /(Supreme Court|judgement|verdict|significance|challenges|impact|reforms|governance|federal|sustainability|inclusive|policy|balance|criticism|accountability|constitutional|implications|structural|transformation|development|conservation|security)/i;
  for (const s of sentences) {
    if (mainsApplications.length >= 4) break;
    if (mainsRe.test(s) && s.length >= 60) {
      const norm = s.slice(0, 45).toLowerCase();
      if (!seenM.has(norm) && !seenF.has(norm)) {
        seenM.add(norm);
        mainsApplications.push(s);
      }
    }
  }

  const excerpt = cleanText(ch.fullText.slice(0, 1400)).replace(/\s+/g, ' ').slice(0, 520);

  return {
    coreSummary,
    keyConcepts: concepts.slice(0, 10),
    prelimsFacts,
    mainsApplications,
    excerpt,
  };
}

// Parse Vivek Singh 450 MCQs
function parseVivekSinghMcqs() {
  const qPages = vivekOcr.filter((p) => p.page >= 2 && p.page <= 68);
  const aPages = vivekOcr.filter((p) => p.page >= 71 && p.page <= 191);

  const qFull = qPages.map((p) => ({ page: p.page, text: p.text || '' }));
  const ansMap = {};
  const expText = aPages.map((p) => p.text || '').join('\n');
  const stripWatermark = (str) =>
    String(str || '')
      .replace(/This\s+Document\s+is\s+Downloaded\s+from[^\n]*/gi, '')
      .replace(/https?:[\s/]*(?:www\.)?examstatic\.com/gi, '')
      .replace(/examstatic\.com/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

  // Split explanations by ^(\d{1,3})\.\s*\(([a-d])\)
  const expLines = expText.split('\n');
  let curQ = null;
  let curAns = '';
  let curBuf = [];
  for (const rawL of expLines) {
    const l = stripWatermark(rawL);
    if (!l || /^\d{1,3}$/.test(l)) continue;
    const m = l.match(/^(\d{1,3})\.\s*\(([a-dA-D])\)(.*)$/);
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= 450) {
      if (curQ !== null) {
        ansMap[curQ] = { answer: curAns.toLowerCase(), explanation: curBuf.join(' ').replace(/\s+/g, ' ').trim() };
      }
      curQ = Number(m[1]);
      curAns = m[2];
      curBuf = m[3] ? [m[3].trim()] : [];
    } else if (curQ !== null && l) {
      curBuf.push(l);
    }
  }
  if (curQ !== null) {
    ansMap[curQ] = { answer: curAns.toLowerCase(), explanation: curBuf.join(' ').replace(/\s+/g, ' ').trim() };
  }

  // Parse Questions 1..450
  const mcqs = [];
  const chapterMap = (qNum) => {
    if (qNum <= 35) return { chapter: 'Macro Fundamentals, GDP, Investment, Growth', mt: 'PRE-ECO-01' };
    if (qNum <= 266) return { chapter: 'Money, Banking, RBI & Financial Markets', mt: 'PRE-ECO-01' };
    if (qNum <= 349) return { chapter: 'Government Budgeting, Fiscal Policy & Taxation', mt: 'PRE-ECO-02' };
    if (qNum <= 377) return { chapter: 'Agriculture, Subsidies & Food Processing', mt: 'GS3-AGR-01' };
    return { chapter: 'Inclusive Growth, Employment, Trade & WTO', mt: 'PRE-ECO-03' };
  };

  const allQLines = [];
  for (const p of qPages) {
    for (const rawL of p.text.split('\n')) {
      const l = stripWatermark(rawL);
      if (l && !/^\d{1,3}$/.test(l)) allQLines.push(l);
    }
  }

  let curNum = null;
  let curQBuf = [];
  const flushQ = () => {
    if (curNum === null || curNum < 1 || curNum > 450) return;
    const raw = curQBuf.join(' ').replace(/\s+/g, ' ').trim();
    const optMatch = raw.match(/\(a\)\s*(.+?)\s*\(b\)\s*(.+?)\s*\(c\)\s*(.+?)\s*\([dD]\)\s*(.+)$/);
    const meta = chapterMap(curNum);
    const ansObj = ansMap[curNum] || {};
    mcqs.push({
      id: `VS-ECO-${curNum}`,
      number: curNum,
      book: 'Vivek Singh Economy 450+ MCQs',
      chapter: meta.chapter,
      microTopicId: meta.mt,
      paper: 'Prelims GS',
      subject: 'Indian Economy',
      question: optMatch ? raw.slice(0, optMatch.index).trim() : raw,
      options: optMatch ? [
        { key: 'a', label: 'A', text: optMatch[1].trim() },
        { key: 'b', label: 'B', text: optMatch[2].trim() },
        { key: 'c', label: 'C', text: optMatch[3].trim() },
        { key: 'd', label: 'D', text: optMatch[4].trim() },
      ] : [],
      answer: ansObj.answer || '',
      explanation: (ansObj.explanation || '').slice(0, 900),
    });
  };

  let expectedMin = 1;
  for (const l of allQLines) {
    const m = l.match(/^(\d{1,3})[.,]?\s+([A-Z].*)$/);
    if (m) {
      const n = Number(m[1]);
      const rest = m[2];
      const joinedCur = curQBuf.join(' ');
      const curHasOptions = /\(a\).+\(b\).+\([dD]\)/i.test(joinedCur);
      // Inner statement lines 1./2./3./4./5. appear BEFORE options (a)-(d) of curNum.
      const isInnerStmt = curNum !== null && n <= 6 && !curHasOptions;
      if (!isInnerStmt && n >= expectedMin && n <= Math.min(450, expectedMin + 25) && rest.length > 10) {
        flushQ();
        curNum = n;
        expectedMin = n + 1;
        curQBuf = [rest];
        continue;
      }
    }
    if (curNum !== null) curQBuf.push(l);
  }
  flushQ();
  return mcqs;
}

console.log('Extracting structured insights for all', chaptersRaw.length, 'chapters...');
const processedChapters = chaptersRaw.map((ch) => {
  const insights = extractInsights(ch);
  const microTopicIds = mapChapterToTopics(ch);
  return {
    id: ch.id,
    bookId: ch.bookId,
    bookTitle: ch.bookTitle,
    bookCategory: ch.bookCategory,
    paper: ch.paper,
    subject: ch.subject,
    chNum: ch.chNum,
    title: ch.title,
    slug: ch.slug,
    startPage: ch.startPage,
    endPage: ch.endPage,
    pageCount: ch.pageCount,
    filename: ch.filename,
    offlineUrl: ch.offlineUrl,
    sizeBytes: ch.sizeBytes,
    sizeMB: ch.sizeMB,
    primaryMicroTopicId: microTopicIds[0],
    microTopicIds,
    ...insights,
  };
});

const vivekMcqs = parseVivekSinghMcqs();
console.log(`Parsed ${vivekMcqs.length} Vivek Singh Economy MCQs (with explanations: ${vivekMcqs.filter((m) => m.explanation).length})`);

// Build compact frontend JSON: src/data/reference_books.json
const booksSummary = manifest.books.map((b) => ({
  bookId: b.bookId,
  bookTitle: b.bookTitle,
  bookCategory: b.bookCategory,
  filename: b.filename,
  paper: b.paper,
  subject: b.subject,
  totalPages: b.totalPages,
  chaptersCount: b.chapters.length,
  defaultTopics: b.defaultTopics,
}));

const refPayload = {
  generatedAt: new Date().toISOString(),
  totalBooks: booksSummary.length,
  totalChapters: processedChapters.length,
  vivekMcqsCount: vivekMcqs.length,
  books: booksSummary,
  chapters: processedChapters,
};
fs.writeFileSync(path.join(DATA_DIR, 'reference_books.json'), JSON.stringify(refPayload, null, 2), 'utf8');
fs.writeFileSync(path.join(DATA_DIR, 'vivek_singh_mcqs.json'), JSON.stringify({ total: vivekMcqs.length, items: vivekMcqs }, null, 2), 'utf8');
console.log('Wrote src/data/reference_books.json and src/data/vivek_singh_mcqs.json');

// Attach referenceChapters & chapter links to topic_discussions.json and syllabus.json
const topicDiscussions = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'topic_discussions.json'), 'utf8'));
for (const topic of topicDiscussions.topics || []) {
  const matched = processedChapters.filter(
    (c) => c.microTopicIds.includes(topic.id) || c.primaryMicroTopicId === topic.id
  );
  topic.referenceChapters = matched.map((c) => ({
    id: c.id,
    bookId: c.bookId,
    bookTitle: c.bookTitle,
    bookCategory: c.bookCategory,
    chNum: c.chNum,
    title: c.title,
    pageCount: c.pageCount,
    sizeMB: c.sizeMB,
    offlineUrl: c.offlineUrl,
    coreSummary: c.coreSummary,
    keyConcepts: c.keyConcepts,
    prelimsFacts: c.prelimsFacts,
    mainsApplications: c.mainsApplications,
  }));
  // Enrich synthesizedBrief with actual split chapters count
  if (matched.length > 0 && !String(topic.synthesizedBrief || '').includes('Indexed Book Chapters:')) {
    topic.synthesizedBrief = `${topic.synthesizedBrief} Indexed Book Chapters: ${matched.length} chapter-split PDFs & insights across Udaan, NCERTs & Standard Texts.`;
  }
}
topicDiscussions.totalReferenceChapters = processedChapters.length;
fs.writeFileSync(path.join(DATA_DIR, 'topic_discussions.json'), JSON.stringify(topicDiscussions, null, 2), 'utf8');

// Also enrich syllabus.json microTopics with clickable chapterRefs matching bookChapters
for (const mt of syllabus.microTopics || []) {
  const matched = processedChapters.filter(
    (c) => c.microTopicIds.includes(mt.id) || c.primaryMicroTopicId === mt.id
  );
  mt.linkedReferenceCount = matched.length;
  mt.referenceChapterIds = matched.map((c) => c.id);
}
fs.writeFileSync(path.join(DATA_DIR, 'syllabus.json'), JSON.stringify(syllabus, null, 2), 'utf8');
console.log('Updated topic_discussions.json and syllabus.json with chapter insights & links!');

// Persist everything into SQLite db/upsc_chakra.db
const esc = (v) => `'${String(v ?? '').replace(/'/g, "''")}'`;
let sql = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS reference_books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  filename TEXT NOT NULL,
  paper TEXT,
  subject TEXT,
  total_pages INTEGER DEFAULT 0,
  chapters_count INTEGER DEFAULT 0,
  default_topics_json TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS reference_chapters (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES reference_books(id),
  book_title TEXT NOT NULL,
  book_category TEXT NOT NULL,
  ch_num TEXT,
  title TEXT NOT NULL,
  paper TEXT,
  subject TEXT,
  start_page INTEGER,
  end_page INTEGER,
  page_count INTEGER,
  offline_url TEXT NOT NULL,
  size_mb REAL DEFAULT 0,
  primary_micro_topic_id TEXT,
  micro_topic_ids_json TEXT NOT NULL DEFAULT '[]',
  core_summary TEXT,
  key_concepts_json TEXT NOT NULL DEFAULT '[]',
  prelims_facts_json TEXT NOT NULL DEFAULT '[]',
  mains_applications_json TEXT NOT NULL DEFAULT '[]',
  excerpt TEXT,
  full_text TEXT
);
CREATE TABLE IF NOT EXISTS sarrthi_resources (
  id TEXT PRIMARY KEY,
  batch TEXT NOT NULL,
  subject TEXT NOT NULL,
  unit_folder TEXT,
  lecture_title TEXT,
  title TEXT NOT NULL,
  kind TEXT NOT NULL,
  date_str TEXT,
  duration TEXT,
  pdf_url TEXT,
  offline_url TEXT,
  micro_topic_id TEXT,
  insights_json TEXT NOT NULL DEFAULT '{}',
  test_meta_json TEXT NOT NULL DEFAULT '{}',
  page_url TEXT
);
CREATE TABLE IF NOT EXISTS practice_mcqs (
  id TEXT PRIMARY KEY,
  source_book TEXT NOT NULL,
  chapter TEXT,
  number INTEGER,
  paper TEXT,
  subject TEXT,
  micro_topic_id TEXT,
  question TEXT NOT NULL,
  options_json TEXT NOT NULL DEFAULT '[]',
  answer TEXT,
  explanation TEXT
);
CREATE INDEX IF NOT EXISTS idx_ref_ch_topic ON reference_chapters(primary_micro_topic_id);
CREATE INDEX IF NOT EXISTS idx_ref_ch_book ON reference_chapters(book_id);
CREATE INDEX IF NOT EXISTS idx_sarrthi_subj ON sarrthi_resources(subject);
CREATE INDEX IF NOT EXISTS idx_sarrthi_topic ON sarrthi_resources(micro_topic_id);
`;

const textById = new Map(chaptersRaw.map((c) => [c.id, cleanText(c.fullText).slice(0, 40000)]));

sql += 'BEGIN TRANSACTION;\nDELETE FROM reference_chapters;\nDELETE FROM reference_books;\nDELETE FROM practice_mcqs;\n';
for (const b of booksSummary) {
  sql += `INSERT INTO reference_books (id, title, category, filename, paper, subject, total_pages, chapters_count, default_topics_json) VALUES (${esc(b.bookId)}, ${esc(b.bookTitle)}, ${esc(b.bookCategory)}, ${esc(b.filename)}, ${esc(b.paper)}, ${esc(b.subject)}, ${b.totalPages}, ${b.chaptersCount}, ${esc(JSON.stringify(b.defaultTopics))});\n`;
}
for (const c of processedChapters) {
  sql += `INSERT INTO reference_chapters (id, book_id, book_title, book_category, ch_num, title, paper, subject, start_page, end_page, page_count, offline_url, size_mb, primary_micro_topic_id, micro_topic_ids_json, core_summary, key_concepts_json, prelims_facts_json, mains_applications_json, excerpt, full_text) VALUES (${esc(c.id)}, ${esc(c.bookId)}, ${esc(c.bookTitle)}, ${esc(c.bookCategory)}, ${esc(c.chNum)}, ${esc(c.title)}, ${esc(c.paper)}, ${esc(c.subject)}, ${c.startPage}, ${c.endPage}, ${c.pageCount}, ${esc(c.offlineUrl)}, ${c.sizeMB}, ${esc(c.primaryMicroTopicId)}, ${esc(JSON.stringify(c.microTopicIds))}, ${esc(c.coreSummary)}, ${esc(JSON.stringify(c.keyConcepts))}, ${esc(JSON.stringify(c.prelimsFacts))}, ${esc(JSON.stringify(c.mainsApplications))}, ${esc(c.excerpt)}, ${esc(textById.get(c.id) || '')});\n`;
  sql += `INSERT OR REPLACE INTO offline_artifacts (url, category, filename, title, paper, year, topper, size_mb, source) VALUES (${esc(c.offlineUrl)}, 'reference', ${esc(c.filename)}, ${esc(`${c.bookTitle} · ${c.title}`)}, ${esc(c.paper)}, '2026', '', ${c.sizeMB}, ${esc(c.bookTitle)});\n`;
}
for (const q of vivekMcqs) {
  sql += `INSERT INTO practice_mcqs (id, source_book, chapter, number, paper, subject, micro_topic_id, question, options_json, answer, explanation) VALUES (${esc(q.id)}, ${esc(q.book)}, ${esc(q.chapter)}, ${q.number}, ${esc(q.paper)}, ${esc(q.subject)}, ${esc(q.microTopicId)}, ${esc(q.question)}, ${esc(JSON.stringify(q.options))}, ${esc(q.answer)}, ${esc(q.explanation)});\n`;
}
sql += `INSERT INTO sync_logs (job_type, status, records_processed, details, ran_at) VALUES ('reference_books_index', 'SUCCESS', ${processedChapters.length + vivekMcqs.length}, ${esc(`Indexed 20 PDFs -> ${booksSummary.length} books, ${processedChapters.length} split chapters, ${vivekMcqs.length} Vivek Singh MCQs`)}, ${esc(new Date().toISOString())});\nCOMMIT;\n`;

fs.writeFileSync('/tmp/update_ref_db.sql', sql, 'utf8');
execFileSync('sqlite3', [DB_PATH], { input: fs.readFileSync('/tmp/update_ref_db.sql') });
console.log('SQLite DB updated cleanly!');
