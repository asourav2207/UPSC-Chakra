import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CA_JSON = path.join(ROOT, 'src', 'data', 'current_affairs.json');
const SYLLABUS_JSON = path.join(ROOT, 'src', 'data', 'syllabus.json');

function decodeXml(raw = '') {
  return String(raw)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const KW_GROUPS = [
  ['PRE-POL', ['constitution', 'parliament', 'supreme court', 'election', 'federal', 'bill', 'act', 'judicial', 'article', 'governor']],
  ['GS2-IR', ['india-', 'summit', 'unsc', 'brics', 'g20', 'quad', 'asean', 'israel', 'china', 'usa', 'russia', 'imf', 'wto', 'france']],
  ['PRE-ECO', ['rbi', 'inflation', 'gdp', 'fiscal', 'budget', 'gst', 'sebi', 'banking', 'rupee', 'export', 'tariff', 'pli', 'economy', 'trade']],
  ['PRE-ENV', ['climate', 'cop', 'biodiversity', 'wildlife', 'wetland', 'ramsar', 'forest', 'emission', 'carbon', 'renewable', 'solar', 'glacier']],
  ['PRE-ST', ['space', 'isro', 'quantum', 'artificial intelligence', 'semiconductor', 'biotech', 'satellite', 'missile', 'defence', 'cyber']],
  ['PRE-HIS-01', ['harappa', 'heritage', 'unesco', 'inscription', 'temple', 'buddh', 'culture', 'museum', 'archaeolog']],
  ['GS1-SOC', ['women', 'gender', 'caste', 'obc', 'reservation', 'tribal', 'population', 'census', 'urban']],
];

async function main() {
  const syllabus = JSON.parse(fs.readFileSync(SYLLABUS_JSON, 'utf8'));
  const microTopics = syllabus.microTopics || [];
  const prev = fs.existsSync(CA_JSON) ? JSON.parse(fs.readFileSync(CA_JSON, 'utf8')) : { magazines: [] };
  const magazines = Array.isArray(prev.magazines) ? [...prev.magazines] : [];
  const seenPdf = new Set(magazines.map((m) => m.pdfUrl));

  const mapTopic = (text) => {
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
    return microTopics.find((m) => m.id.startsWith(bestPref)) || microTopics[0];
  };

  // 1. Check Indian Express Digital Plus new PDF issues
  try {
    const dpRes = await fetch('https://indianexpress.com/digital-plus/', { headers: { 'User-Agent': 'Mozilla/5.0' } });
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

  // 2. Pull live RSS feeds
  const feeds = [
    ['Indian Express UPSC', 'UPSC Express', 'https://indianexpress.com/section/upsc-current-affairs/feed/'],
    ['Indian Express Editorial', 'Editorial', 'https://indianexpress.com/section/opinion/editorials/feed/'],
    ['Indian Express Explained', 'Explained', 'https://indianexpress.com/section/explained/feed/'],
    ['Indian Express National', 'National', 'https://indianexpress.com/section/india/feed/'],
    ['Indian Express World', 'International', 'https://indianexpress.com/section/world/feed/'],
    ['The Hindu Editorial', 'Editorial', 'https://www.thehindu.com/opinion/editorial/feeder/default.rss'],
    ['The Hindu National', 'National', 'https://www.thehindu.com/news/national/feeder/default.rss'],
    ['The Hindu International', 'International', 'https://www.thehindu.com/news/international/feeder/default.rss'],
    ['LiveMint Economy', 'Economy', 'https://www.livemint.com/rss/economy'],
    ['InsightsIAS Daily CA', 'UPSC Magazine', 'https://www.insightsonindia.com/feed/'],
  ];

  const items = [];
  const seenTitle = new Set();

  for (const [src, cat, url] of feeds) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!r.ok) continue;
      const xml = await r.text();
      const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
      for (const blk of blocks.slice(0, 10)) {
        const title = decodeXml((blk.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]);
        const desc = decodeXml((blk.match(/<description>([\s\S]*?)<\/description>/i) || [])[1]);
        const link = decodeXml((blk.match(/<link>([\s\S]*?)<\/link>/i) || [])[1]);
        const pubDate = decodeXml((blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1]).slice(0, 22);
        if (!title || seenTitle.has(title.toLowerCase())) continue;
        seenTitle.add(title.toLowerCase());
        const mt = mapTopic(`${title} ${desc}`);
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
          mcq: {
            mcqId: `CA-MCQ-${idx}`,
            stem: `With reference to "${title}" (${src}), consider the following statements:`,
            statements: [
              `1. ${(sents[0] || `${title} highlights a key institutional or policy development under ${mt.subject}.`).slice(0, 175)}`,
              `2. ${(sents[1] || `Core issues interface directly with "${(mt.subPoints || [])[0] || mt.title}".`).slice(0, 175)}`,
              `3. Integrating dynamic developments with static provisions improves precision in ${mt.paper}.`,
            ],
            questionPrompt: 'Which of the statements given above is/are consistent with the briefing?',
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
      // Skip transient error
    }
  }

  const out = {
    generatedAt: new Date().toISOString(),
    sourcesCount: feeds.length,
    totalItems: items.length,
    magazines,
    items,
  };
  fs.writeFileSync(CA_JSON, JSON.stringify(out, null, 2), 'utf8');
  console.log(`Daily sync complete: ${items.length} CA items, ${magazines.length} IE Digital Plus magazines.`);
}

main();
