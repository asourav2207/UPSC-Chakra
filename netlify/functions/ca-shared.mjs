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

export async function runLiveCaSync({ cookie = '', trigger = 'manual' } = {}) {
  const syllabus = loadBundledJson('syllabus.json', { microTopics: [] });
  const microTopics = syllabus.microTopics || [];
  const bundledCa = loadBundledJson('current_affairs.json', { items: [], magazines: [] });
  const store = getDbStore();

  const existing = (await store.get('ca_latest', { type: 'json', consistency: 'strong' }).catch(() => null)) || bundledCa;
  const magazines = Array.isArray(existing.magazines) ? [...existing.magazines] : [];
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
    return microTopics.find((m) => m.id.startsWith(bestPref)) || microTopics[0] || {
      id: 'PRE-POL-01',
      paper: 'Prelims GS',
      subject: 'Indian Polity',
      title: 'Constitutional & Institutional Frameworks',
      subPoints: ['Polity & Governance'],
    };
  };

  // 1. Pull Indian Express Digital Plus catalog
  const hdr = { 'User-Agent': 'Mozilla/5.0' };
  if (cookie) hdr.Cookie = cookie;
  try {
    const dpRes = await fetch('https://indianexpress.com/digital-plus/', { headers: hdr });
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
          offlineUrl: pdfUrl,
          paper: mt.paper,
          subject: mt.subject,
          microTopicId: mt.id,
          microTopicTitle: mt.title,
          excerpt: `Synced live from Indian Express Digital Plus (${fname}).`,
        });
      }
    }
  } catch {
    // Non-fatal
  }

  // 2. Pull live feeds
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

  await Promise.all(
    feeds.map(async ([src, cat, url]) => {
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!res.ok) return;
        const xml = await res.text();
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
        // Skip single feed errors cleanly
      }
    })
  );

  // If external feeds unreachable or empty, keep existing cached items cleanly
  const finalItems = items.length ? items : existing.items || [];
  const payload = {
    generatedAt: new Date().toISOString(),
    syncSchedule: 'Daily at 10:00 PM IST (22:00 IST)',
    trigger,
    sourcesCount: feeds.length,
    totalItems: finalItems.length,
    magazines,
    items: finalItems,
  };

  await store.setJSON('ca_latest', payload);
  await store.setJSON('sync_last', {
    jobType: trigger === 'scheduled_2200_ist' ? 'nightly_10pm_ist_sync' : 'cloud_ca_sync',
    status: 'SUCCESS',
    recordsProcessed: finalItems.length + magazines.length,
    schedule: '22:00 IST Daily (cron 30 16 * * *)',
    ranAt: payload.generatedAt,
  });

  return payload;
}
