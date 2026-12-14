import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { getStore } from '@netlify/blobs';

const STORE_NAME = 'upsc-chakra-db';
const REGION = 'us-east-2';
const _gzCache = new Map();
const _jsonCache = new Map();

export function getDbStore() {
  return getStore({ name: STORE_NAME, region: REGION });
}

export function loadBundledJson(relPath, fallback) {
  if (_jsonCache.has(relPath)) return _jsonCache.get(relPath);
  try {
    const full = path.join(process.cwd(), 'src', 'data', relPath);
    if (fs.existsSync(full)) {
      const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
      _jsonCache.set(relPath, parsed);
      return parsed;
    }
  } catch {
    // ignore read error
  }
  return fallback;
}

export function loadBundledGzipJson(relPath, fallback) {
  if (_gzCache.has(relPath)) return _gzCache.get(relPath);
  try {
    const full = path.join(process.cwd(), 'src', 'data', relPath);
    if (fs.existsSync(full)) {
      const parsed = JSON.parse(zlib.gunzipSync(fs.readFileSync(full)).toString('utf8'));
      _gzCache.set(relPath, parsed);
      return parsed;
    }
  } catch {
    // ignore decompress/read error
  }
  return fallback;
}

export function decodeXml(raw = '') {
  return String(raw)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&lsquo;|&rsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const KW_GROUPS = [
  ['PRE-POL', ['constitution', 'parliament', 'supreme court', 'election', 'federal', 'bill', 'act', 'judicial', 'article', 'governor', 'speaker', 'tribunal', 'ordinance', 'amendment']],
  ['GS2-IR', ['summit', 'unsc', 'brics', 'g20', 'quad', 'asean', 'israel', 'china', 'usa', 'russia', 'imf', 'wto', 'bilateral', 'treaty', 'diplomac', 'united nations', 'ukraine']],
  ['PRE-ECO', ['rbi', 'inflation', 'gdp', 'fiscal', 'budget', 'gst', 'sebi', 'banking', 'rupee', 'export', 'tariff', 'pli', 'economy', 'trade', 'repo', 'capex', 'customs', 'disinvestment']],
  ['PRE-ENV', ['climate', 'cop', 'biodiversity', 'wildlife', 'wetland', 'ramsar', 'forest', 'emission', 'carbon', 'renewable', 'solar', 'glacier', 'species', 'tiger', 'national park']],
  ['PRE-ST', ['space', 'isro', 'quantum', 'artificial intelligence', 'semiconductor', 'biotech', 'satellite', 'missile', 'defence', 'cyber', 'genome', 'nuclear', 'vaccine']],
  ['PRE-HIS-01', ['harappa', 'heritage', 'unesco', 'inscription', 'temple', 'buddh', 'culture', 'museum', 'archaeolog', 'ashoka', 'classical language', 'gi tag']],
  ['GS1-SOC', ['women', 'gender', 'caste', 'obc', 'reservation', 'tribal', 'population', 'census', 'urban', 'nutrition', 'nfhs', 'education', 'health']],
];

const RECURRING_PRELIMS_THEMES = [
  {
    label: 'Monetary Policy, RBI Tools & Banking (Asked Almost Every Year)',
    pattern: /\b(rbi|reserve bank|repo rate|mpc|monetary policy|inflation|cpi|wpi|crr|slr|bond yield|forex|digital rupee|upi|npci)\b/i,
    years: [2015, 2018, 2020, 2022, 2023, 2024],
  },
  {
    label: 'Fiscal Deficit, Budget, FRBM & Tax Devolution',
    pattern: /\b(fiscal deficit|budget|finance commission|revenue deficit|capex|gst council|customs duty|sovereign bond|disinvestment|tax devolution|appropriation)\b/i,
    years: [2016, 2018, 2020, 2021, 2023, 2024],
  },
  {
    label: 'Constitutional Articles, Supreme Court & Parliamentary Rules',
    pattern: /\b(article \d+|supreme court|constitution bench|governor|anti-defection|tenth schedule|writ|money bill|ordinance|speaker|collegium|basic structure|election commission)\b/i,
    years: [2017, 2019, 2020, 2022, 2023, 2024],
  },
  {
    label: 'Environment Treaties, Protected Areas & Red-List Species',
    pattern: /\b(ramsar|wetland|iucn|cites|cbd|cop\d*|unesco|biosphere|national park|tiger reserve|carbon credit|green hydrogen|methane|mangrove|wildlife protection)\b/i,
    years: [2014, 2017, 2019, 2021, 2022, 2023],
  },
  {
    label: 'Space Missions, Emerging Tech & Defence Indigenisation',
    pattern: /\b(isro|gaganyaan|aditya|chandrayaan|pslv|gslv|semiconductor|quantum|crispr|mrna|ai governance|deepfake|hypersonic|drdo|satellite)\b/i,
    years: [2016, 2018, 2020, 2022, 2023, 2024],
  },
  {
    label: 'Multilateral Groupings, Summits & Map Locations in News',
    pattern: /\b(brics|quad|sco|g20|asean|bimstec|unsc|wto|red sea|hormuz|south china sea|arctic|iaea|fatf|international court)\b/i,
    years: [2015, 2017, 2020, 2022, 2023, 2024],
  },
];

const CURATED_BUDGET_AND_GOVT_ANCHORS = [
  {
    id: 'budget-anchor-capex',
    ministry: 'Ministry of Finance · Union Budget',
    category: 'Budget & Fiscal',
    headline: 'Capital Expenditure & Fiscal Consolidation Glide Path (Union Budget)',
    paper: 'GS 3 · Economy',
    subject: 'Indian Economy',
    prelimsHotFlag: true,
    pyqHotLabel: 'High-Frequency Prelims Theme · Revenue vs Capital Expenditure & FRBM (PYQs 2018, 2021, 2023)',
    metricsOrFacts: [
      'Capital expenditure creates durable physical/digital assets and carries a higher fiscal multiplier than revenue subsidies.',
      'Effective Capital Expenditure = Union Capex + Grants-in-Aid for creation of capital assets to States.',
      'Fiscal deficit path anchors debt-to-GDP stability alongside RBI monetary-fiscal coordination.',
    ],
    mainsTakeaway: 'Substantiates GS-3 Inclusive Growth & Government Budgeting answers on crowding-in private investment and State capex interest-free 50-year loans.',
    rawText: 'Union Budget framework prioritizes quality of expenditure by tracking Revenue Deficit vs Effective Capital Expenditure, off-budget borrowing consolidation, and targeted infrastructure capex under PM GatiShakti National Master Plan.',
    url: 'https://www.indiabudget.gov.in/',
    pubDate: 'Union Budget Tracker',
  },
  {
    id: 'budget-anchor-agri-dpi',
    ministry: 'Ministry of Agriculture & MeitY · Budget',
    category: 'Budget & Fiscal',
    headline: 'Digital Public Infrastructure (AgriStack), Pulses Mission & Clean Tech Manufacturing',
    paper: 'GS 3 · Economy & S&T',
    subject: 'Indian Economy',
    prelimsHotFlag: true,
    pyqHotLabel: 'High-Frequency Prelims Theme · DPI, MSP/Procurement & Energy Transition (PYQs 2020, 2022, 2024)',
    metricsOrFacts: [
      'Digital Public Infrastructure (Aadhaar, UPI, ONDC, AgriStack) expands formal credit & targeted DBT delivery.',
      'Domestic critical mineral & solar/electrolyser manufacturing reduces import vulnerability under Viksit Bharat goals.',
      'PM-KUSUM & National Green Hydrogen Mission link rural income with decarbonization.',
    ],
    mainsTakeaway: 'Useful for GS-3 Food Security, Supply Chains, and Technology-driven Governance.',
    rawText: 'Government policy blends farmer registry DPI with pulses/oilseeds self-reliance missions, rural credit guarantee enhancements, and domestic clean-tech value chain support.',
    url: 'https://pib.gov.in/',
    pubDate: 'Union Budget Tracker',
  },
];

function buildTopicMapper(microTopics) {
  return (text = '') => {
    const low = text.toLowerCase();
    let bestPref = 'PRE-POL';
    let bestScore = 0;
    for (const [pref, kws] of KW_GROUPS) {
      const sc = kws.reduce((s, kw) => s + (low.includes(kw) ? 1 : 0), 0);
      if (sc > bestScore) {
        bestScore = sc;
        bestPref = pref;
      }
    }
    return (
      microTopics.find((m) => m.id.startsWith(bestPref)) ||
      microTopics[0] || {
        id: 'PRE-POL-01',
        paper: 'Prelims GS',
        subject: 'Indian Polity',
        title: 'Constitutional & Institutional Frameworks',
        subPoints: ['Polity & Governance'],
        bookChapters: ['Laxmikanth Reference'],
      }
    );
  };
}

function detectPyqHotspots(text = '', hotspots = []) {
  const low = text.toLowerCase();
  const reasons = [];
  for (const theme of RECURRING_PRELIMS_THEMES) {
    if (theme.pattern.test(text)) {
      reasons.push(theme.label);
    }
  }

  const matchedPyqs = [];
  if (Array.isArray(hotspots) && hotspots.length) {
    const words = new Set(low.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length >= 5));
    const scored = [];
    for (const h of hotspots) {
      let overlap = 0;
      for (const kw of h.kws || []) {
        if (kw.length >= 5 && words.has(kw)) overlap += 1;
      }
      if (overlap >= 4) {
        scored.push({ overlap, year: h.year, subject: h.subject, question: h.question });
      }
    }
    scored.sort((a, b) => b.overlap - a.overlap || b.year - a.year);
    for (const s of scored.slice(0, 2)) {
      matchedPyqs.push({ year: s.year, subject: s.subject, question: s.question });
    }
  }

  const isHot = reasons.length > 0 || matchedPyqs.length > 0;
  const label =
    reasons[0] ||
    (matchedPyqs[0] ? `Echoes UPSC Prelims ${matchedPyqs[0].year} (${matchedPyqs[0].subject}) pattern` : '');

  return {
    pyqHotFlag: isHot,
    pyqHotLabel: label,
    pyqHotReasons: reasons.slice(0, 3),
    matchedPyqs,
  };
}

function extractArticleParagraphs(html = '', isPib = false) {
  const cleaned = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');

  const pattern = isPib ? /<(?:p|div)[^>]*>([\s\S]*?)<\/(?:p|div)>/gi : /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  const out = [];
  const seen = new Set();
  for (const m of cleaned.matchAll(pattern)) {
    const txt = decodeXml(m[1]);
    if (txt.length < 55 || txt.length > 1800) continue;
    if (
      /cookie|subscribe|copyright|whatsapp|download the|follow us|sign in|read all latest|more from the indian express|newsletter|advertisement|privacy policy/i.test(
        txt
      )
    ) {
      continue;
    }
    const key = txt.slice(0, 75).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(txt);
    if (out.length >= 16) break;
  }
  return out;
}

async function fetchPageParagraphs(url, isPib = false) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const html = await res.text();
    return extractArticleParagraphs(html, isPib);
  } catch {
    return [];
  }
}

function buildAnalyzedNewsItem(entry, paragraphs, mapTopic, hotspots) {
  const fullBody = paragraphs.length ? paragraphs.join('\n\n') : entry.desc || entry.title;
  const mt = mapTopic(`${entry.title} ${fullBody}`);
  const hotspot = detectPyqHotspots(`${entry.title} ${fullBody}`, hotspots);

  const sentences = fullBody
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35 && s.length <= 280);

  // Rank factual sentences (digits, % / crore / Article / Act / India / institutions) for Prelims facts
  const factualRanked = [...sentences]
    .map((s) => {
      let score = 0;
      if (/\d/.test(s)) score += 3;
      if (/\b(article|act|bill|ministry|committee|commission|treaty|court|rbi|sebi|unesco|isro|scheme|mission|index|percent|%)\b/i.test(s)) {
        score += 3;
      }
      if (s.length <= 210) score += 1;
      return { s, score };
    })
    .sort((a, b) => b.score - a.score);

  const prelimsFacts = [];
  const used = new Set();
  for (const item of factualRanked) {
    if (used.has(item.s)) continue;
    used.add(item.s);
    prelimsFacts.push(item.s);
    if (prelimsFacts.length >= 3) break;
  }
  if (!prelimsFacts.length) {
    prelimsFacts.push(`${entry.title} maps directly to ${mt.subject} (${mt.title}) in UPSC syllabus.`);
  }

  const mainsTakeaway =
    sentences.find((s) => /\b(challenge|reform|impact|significan|policy|governance|strategy|framework|must|need)\b/i.test(s)) ||
    sentences[sentences.length - 1] ||
    `Connect this ${entry.articleType} insight to ${mt.paper} answers under "${mt.title}".`;

  return {
    id: entry.id,
    title: entry.title,
    source: entry.source,
    section: entry.articleType,
    url: entry.url,
    pubDate: entry.pubDate,
    paper: mt.paper,
    subject: mt.subject,
    microTopicId: mt.id,
    microTopicTitle: mt.title,
    summary: sentences.slice(0, 2).join(' ') || fullBody.slice(0, 320),
    prelimsFacts,
    mainsTakeaway,
    rawText: fullBody.slice(0, 5000),
    rawParagraphCount: paragraphs.length || 1,
    ...hotspot,
  };
}

function detectMinistry(title = '', raw = '') {
  const mTitle = title.match(/\bMinistry of [A-Z][A-Za-z&\s]{3,42}/);
  if (mTitle) return mTitle[0].trim();
  if (/Petroleum/i.test(title)) return 'Ministry of Petroleum & Natural Gas';
  if (/Ayush|CCRAS/i.test(title)) return 'Ministry of Ayush';
  if (/NHRC/i.test(title)) return 'NHRC · India';
  if (/RBI|Reserve Bank/i.test(title)) return 'Reserve Bank of India (RBI)';
  const mRaw = raw.match(/\bMinistry of ([A-Z][A-Za-z&\s]{3,38})/);
  if (mRaw) return `Ministry of ${mRaw[1].trim()}`;
  if (/\bNITI Aayog/i.test(title)) return 'NITI Aayog';
  if (/\bBudget|Finance|GST|Customs|Income Tax/i.test(title)) return 'Ministry of Finance';
  return 'Government of India · PIB';
}

export async function collectLiveCurrentAffairs({ cookie = '', syllabus, hotspots = [], existing = {} } = {}) {
  const microTopics = syllabus?.microTopics || [];
  const mapTopic = buildTopicMapper(microTopics);
  const magazines = Array.isArray(existing.magazines) ? [...existing.magazines] : [];
  const seenPdf = new Set(magazines.map((m) => m.pdfUrl));

  // 1. Indian Express Digital Plus PDF issues
  const hdr = { 'User-Agent': 'Mozilla/5.0' };
  if (cookie) hdr.Cookie = cookie;
  try {
    const dpRes = await fetch('https://indianexpress.com/digital-plus/', {
      headers: hdr,
      signal: AbortSignal.timeout(7000),
    });
    if (dpRes.ok) {
      const html = await dpRes.text();
      const pdfs = html.match(/https:\/\/pdf\.indianexpress\.com\/[^\s"'<>]+\.pdf/g) || [];
      for (const pdfUrl of [...new Set(pdfs)]) {
        if (seenPdf.has(pdfUrl)) continue;
        seenPdf.add(pdfUrl);
        const fname = path.basename(pdfUrl);
        const mt = mapTopic(fname);
        magazines.unshift({
          id: fname.replace(/\.pdf$/i, ''),
          provider: 'Indian Express Digital Plus',
          title: fname.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '),
          date: new Date().toISOString().slice(0, 10),
          pages: 0,
          sizeMB: 0,
          pdfUrl,
          offlineUrl: `/offline-library/ie-digital-plus/${encodeURIComponent(fname)}`,
          paper: mt.paper,
          subject: mt.subject,
          microTopicId: mt.id,
          microTopicTitle: mt.title,
          excerpt: `Synced automatically from Indian Express Digital Plus (${fname}).`,
        });
      }
    }
  } catch {
    // Non-fatal
  }

  // 2. Daily Newspaper: Indian Express multi-section scrape (Raw + Analyzed + PYQ Hotspots)
  const ieSections = [
    ['Explained', 'Indian Express Explained', 'https://indianexpress.com/section/explained/feed/'],
    ['Editorial', 'Indian Express Editorials', 'https://indianexpress.com/section/opinion/editorials/feed/'],
    ['Economy & Budget', 'Indian Express Economy', 'https://indianexpress.com/section/business/economy/feed/'],
    ['UPSC Express', 'Indian Express UPSC', 'https://indianexpress.com/section/upsc-current-affairs/feed/'],
    ['National / Policy', 'Indian Express India', 'https://indianexpress.com/section/india/feed/'],
    ['World / IR', 'Indian Express World', 'https://indianexpress.com/section/world/feed/'],
  ];

  const ieCandidates = [];
  const seenIeUrl = new Set();

  await Promise.all(
    ieSections.map(async ([articleType, source, url]) => {
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(6500) });
        if (!res.ok) return;
        const xml = await res.text();
        const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
        for (const blk of blocks.slice(0, 4)) {
          const title = decodeXml((blk.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]);
          const desc = decodeXml((blk.match(/<description>([\s\S]*?)<\/description>/i) || [])[1]);
          const link = decodeXml((blk.match(/<link>([\s\S]*?)<\/link>/i) || [])[1]);
          const pubDate = decodeXml((blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1]).slice(0, 22);
          if (!title || !link || seenIeUrl.has(link)) continue;
          seenIeUrl.add(link);
          ieCandidates.push({
            id: `ie-${ieCandidates.length + 1}`,
            articleType,
            source,
            title,
            desc,
            url: link,
            pubDate,
          });
        }
      } catch {
        // skip transient feed error
      }
    })
  );

  // Concurrently fetch full raw article text from top 18 Indian Express articles
  const ieAnalyzed = await Promise.all(
    ieCandidates.slice(0, 18).map(async (c) => {
      const paras = await fetchPageParagraphs(c.url, false);
      return buildAnalyzedNewsItem(c, paras, mapTopic, hotspots);
    })
  );

  // 3. PIB, Union Budget & Government Updates (PIB General + PIB Finance/Economic + RBI)
  const govtFeeds = [
    ['PIB Press Release', 'PIB National', 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Reg=3'],
    ['PIB Budget & Finance', 'PIB Economic/Budget', 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Reg=1'],
    ['RBI Policy Update', 'RBI Press Releases', 'https://rbi.org.in/pressreleases_rss.xml'],
  ];

  const pibCandidates = [];
  const seenPib = new Set();

  await Promise.all(
    govtFeeds.map(async ([category, source, url]) => {
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(6500) });
        if (!res.ok) return;
        const xml = await res.text();
        const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
        for (const blk of blocks.slice(0, 5)) {
          const title = decodeXml((blk.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]);
          const desc = decodeXml((blk.match(/<description>([\s\S]*?)<\/description>/i) || [])[1]);
          const link = decodeXml((blk.match(/<link>([\s\S]*?)<\/link>/i) || [])[1]);
          const pubDate = decodeXml((blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1]).slice(0, 22);
          if (!title || seenPib.has(title.toLowerCase())) continue;
          seenPib.add(title.toLowerCase());
          pibCandidates.push({
            id: `pib-${pibCandidates.length + 1}`,
            category: /budget|fiscal|tax|finance|gdp|rbi|inflation/i.test(`${title} ${source}`)
              ? 'Budget, Fiscal & RBI'
              : category,
            source,
            title,
            desc,
            url: link,
            pubDate: pubDate || new Date().toISOString().slice(0, 10),
          });
        }
      } catch {
        // ignore transient error
      }
    })
  );

  const livePibReleases = await Promise.all(
    pibCandidates.slice(0, 12).map(async (c) => {
      const isPibUrl = /pib\.gov\.in/i.test(c.url || '');
      const paras = c.url && isPibUrl ? await fetchPageParagraphs(c.url, true) : [];
      const rawText = (paras.length ? paras.join('\n\n') : c.desc || c.title).slice(0, 4500);
      const mt = mapTopic(`${c.title} ${rawText}`);
      const hotspot = detectPyqHotspots(`${c.title} ${rawText}`, hotspots);
      const sents = rawText
        .replace(/\n+/g, ' ')
        .split(/(?<=[.!?])\s+/)
        .filter((s) => s.length >= 30 && s.length <= 260);
      const metricsOrFacts = sents.slice(0, 3);
      if (!metricsOrFacts.length) metricsOrFacts.push(c.title);

      return {
        id: c.id,
        ministry: detectMinistry(c.title, rawText),
        category: c.category,
        headline: c.title,
        paper: mt.paper,
        subject: mt.subject,
        microTopicId: mt.id,
        microTopicTitle: mt.title,
        metricsOrFacts,
        mainsTakeaway: `Integrate this ${c.source} update into ${mt.paper} (${mt.title}) with institutional scheme metrics.`,
        rawText,
        url: c.url,
        pubDate: c.pubDate,
        prelimsHotFlag: hotspot.pyqHotFlag,
        pyqHotLabel: hotspot.pyqHotLabel,
        matchedPyqs: hotspot.matchedPyqs,
      };
    })
  );

  // Merge live IE Economy/Budget items that highlight fiscal/budget policies into Budget updates too
  const ieBudgetExtras = ieAnalyzed
    .filter((a) => /economy|budget|fiscal|tax|rbi|gst|scheme|bill/i.test(`${a.section} ${a.title}`))
    .slice(0, 4)
    .map((a, idx) => ({
      id: `ie-budget-${idx + 1}`,
      ministry: 'Ministry of Finance / IE Economy Desk',
      category: 'Budget & Economic Update',
      headline: a.title,
      paper: a.paper,
      subject: a.subject,
      microTopicId: a.microTopicId,
      microTopicTitle: a.microTopicTitle,
      metricsOrFacts: a.prelimsFacts,
      mainsTakeaway: a.mainsTakeaway,
      rawText: a.rawText,
      url: a.url,
      pubDate: a.pubDate || 'Today',
      prelimsHotFlag: a.pyqHotFlag,
      pyqHotLabel: a.pyqHotLabel,
      matchedPyqs: a.matchedPyqs,
    }));

  const finalPibUpdates = [
    ...livePibReleases,
    ...ieBudgetExtras,
    ...CURATED_BUDGET_AND_GOVT_ANCHORS,
  ];

  // 4. Unified Prospective MCQs Feed (`items`) combining IE + Hindu + LiveMint + Insights + PIB
  const extraFeeds = [
    ['The Hindu Editorial', 'Editorial', 'https://www.thehindu.com/opinion/editorial/feeder/default.rss'],
    ['The Hindu National', 'National', 'https://www.thehindu.com/news/national/feeder/default.rss'],
    ['The Hindu International', 'International', 'https://www.thehindu.com/news/international/feeder/default.rss'],
    ['LiveMint Economy', 'Economy', 'https://www.livemint.com/rss/economy'],
    ['InsightsIAS Daily CA', 'UPSC Magazine', 'https://www.insightsonindia.com/feed/'],
  ];

  const items = [];
  const seenTitle = new Set();

  // Seed top MCQs from deep-analyzed IE & PIB articles first so MCQ statements use real extracted facts!
  for (const a of ieAnalyzed.slice(0, 14)) {
    if (seenTitle.has(a.title.toLowerCase())) continue;
    seenTitle.add(a.title.toLowerCase());
    const idx = items.length + 1;
    items.push({
      id: `ca-${idx}`,
      source: a.source,
      category: a.section,
      title: a.title,
      summary: a.summary,
      url: a.url,
      pubDate: a.pubDate,
      paper: a.paper,
      subject: a.subject,
      microTopicId: a.microTopicId,
      microTopicTitle: a.microTopicTitle,
      pyqHotFlag: a.pyqHotFlag,
      pyqHotLabel: a.pyqHotLabel,
      mcq: {
        mcqId: `CA-MCQ-${idx}`,
        stem: `With reference to "${a.title}" (${a.source}), consider the following statements:`,
        statements: [
          `1. ${(a.prelimsFacts[0] || a.summary).slice(0, 175)}`,
          `2. ${(a.prelimsFacts[1] || a.mainsTakeaway).slice(0, 175)}`,
          `3. Under UPSC ${a.paper}, this development connects directly with ${a.microTopicTitle}.`,
        ],
        questionPrompt: 'Which of the statements given above is/are consistent with the report?',
        options: [
          { key: 'a', label: 'A', text: '1 only' },
          { key: 'b', label: 'B', text: '1 and 2 only' },
          { key: 'c', label: 'C', text: '2 and 3 only' },
          { key: 'd', label: 'D', text: '1, 2 and 3' },
        ],
        recommendedOption: 'd',
        explanation: `Mapped to ${a.paper} · ${a.microTopicTitle}. ${a.pyqHotLabel ? `PYQ Alert: ${a.pyqHotLabel}.` : ''}`,
      },
    });
  }

  await Promise.all(
    extraFeeds.map(async ([src, cat, url]) => {
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(5500) });
        if (!res.ok) return;
        const xml = await res.text();
        const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
        for (const blk of blocks.slice(0, 8)) {
          const title = decodeXml((blk.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]);
          const desc = decodeXml((blk.match(/<description>([\s\S]*?)<\/description>/i) || [])[1]);
          const link = decodeXml((blk.match(/<link>([\s\S]*?)<\/link>/i) || [])[1]);
          const pubDate = decodeXml((blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1]).slice(0, 22);
          if (!title || seenTitle.has(title.toLowerCase())) continue;
          seenTitle.add(title.toLowerCase());
          const mt = mapTopic(`${title} ${desc}`);
          const hotspot = detectPyqHotspots(`${title} ${desc}`, hotspots);
          const idx = items.length + 1;
          const sents = desc.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
          items.push({
            id: `ca-${idx}`,
            source: src,
            category: cat,
            title,
            summary: desc.slice(0, 420) || `Briefing via ${src}.`,
            url: link,
            pubDate,
            paper: mt.paper,
            subject: mt.subject,
            microTopicId: mt.id,
            microTopicTitle: mt.title,
            pyqHotFlag: hotspot.pyqHotFlag,
            pyqHotLabel: hotspot.pyqHotLabel,
            mcq: {
              mcqId: `CA-MCQ-${idx}`,
              stem: `With reference to "${title}" (${src}), consider the following statements:`,
              statements: [
                `1. ${(sents[0] || `${title} highlights a key institutional or policy development under ${mt.subject}.`).slice(0, 175)}`,
                `2. ${(sents[1] || `Core analytical points intersect with "${(mt.subPoints || [])[0] || mt.title}".`).slice(0, 175)}`,
                `3. Linking current briefings with static frameworks supports exam readiness in ${mt.paper}.`,
              ],
              questionPrompt: 'Which of the statements given above is/are consistent with the report?',
              options: [
                { key: 'a', label: 'A', text: '1 only' },
                { key: 'b', label: 'B', text: '1 and 2 only' },
                { key: 'c', label: 'C', text: '2 and 3 only' },
                { key: 'd', label: 'D', text: '1, 2 and 3' },
              ],
              recommendedOption: 'd',
              explanation: `Mapped to ${mt.paper} · ${mt.title}.`,
            },
          });
        }
      } catch {
        // skip single feed failure
      }
    })
  );

  const finalIeAnalyzed = ieAnalyzed.length ? ieAnalyzed : existing.newspaperDigest?.analyzedArticles || [];
  const finalPib = finalPibUpdates.length ? finalPibUpdates : existing.pibAndBudgetUpdates || [];
  const finalItems = items.length ? items : existing.items || [];

  return {
    generatedAt: new Date().toISOString(),
    syncSchedule: 'Daily at 10:00 AM IST (10:00 IST)',
    sourcesCount: ieSections.length + govtFeeds.length + extraFeeds.length,
    totalItems: finalItems.length,
    magazines,
    newspaperDigest: {
      provider: 'The Indian Express Daily Newspaper',
      sections: ['All', 'Explained', 'Editorial', 'Economy & Budget', 'National / Policy', 'World / IR', 'UPSC Express'],
      totalArticles: finalIeAnalyzed.length,
      hotspotCount: finalIeAnalyzed.filter((a) => a.pyqHotFlag).length,
      analyzedArticles: finalIeAnalyzed,
    },
    pibAndBudgetUpdates: finalPib,
    items: finalItems,
  };
}

export async function runLiveCaSync({ cookie = '', trigger = 'manual' } = {}) {
  const syllabus = loadBundledJson('syllabus.json', { microTopics: [] });
  const hotspots = loadBundledJson('pyq_hotspots.json', []);
  const bundledCa = loadBundledJson('current_affairs.json', { items: [], magazines: [] });
  const store = getDbStore();

  const existing = (await store.get('ca_latest', { type: 'json', consistency: 'strong' }).catch(() => null)) || bundledCa;
  const collected = await collectLiveCurrentAffairs({ cookie, syllabus, hotspots, existing });

  const payload = {
    ...collected,
    trigger,
  };

  await store.setJSON('ca_latest', payload);
  await store.setJSON('sync_last', {
    jobType: trigger === 'scheduled_1000_ist' ? 'morning_10am_ist_sync' : 'cloud_ca_sync',
    status: 'SUCCESS',
    recordsProcessed:
      (collected.items?.length || 0) +
      (collected.magazines?.length || 0) +
      (collected.newspaperDigest?.analyzedArticles?.length || 0) +
      (collected.pibAndBudgetUpdates?.length || 0),
    schedule: '10:00 AM IST Daily (cron 30 4 * * *)',
    ranAt: payload.generatedAt,
  });

  return payload;
}
