import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  blindIndex,
  decryptField,
  encryptField,
  extractBearerOrCookieToken,
  hashOtp,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './netlify/functions/auth-crypto.mjs';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 4173);
const DIST_DIR = path.join(__dirname, 'dist');
const OFFLINE_DIR = path.join(__dirname, 'offline-library');
const DATA_DIR = path.join(__dirname, 'src', 'data');
const DB_PATH = path.join(__dirname, 'db', 'upsc_chakra.db');
const AUTH_DB_PATH = path.join(__dirname, 'db', 'upsc_auth.db');
const AUTH_SCHEMA_PATH = path.join(__dirname, 'db', 'auth_schema.sql');
const SARRTHI_JSON = path.join(DATA_DIR, 'sarrthi.json');
const OFFLINE_INDEX_JSON = path.join(DATA_DIR, 'offline_library.json');
const CA_JSON = path.join(DATA_DIR, 'current_affairs.json');
const SYLLABUS_JSON = path.join(DATA_DIR, 'syllabus.json');

const KNOWN_BATCH_IDS = [
  '6a1b0b370e2e0f6c257c2507', // Batch 7
  '6a671b72704e59fa9077618a', // E7 Mentorship
  '6a0d3c364d7c3199483fd8e0', // Beginners' Kit
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.ics': 'text/calendar; charset=utf-8',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function walkFilesRec(dir, prefixParts = []) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir).filter((f) => !f.startsWith('.')).sort()) {
    const fullPath = path.join(dir, entry);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...walkFilesRec(fullPath, [...prefixParts, entry]));
    } else if (stat.isFile()) {
      results.push({ fullPath, relParts: [...prefixParts, entry], size: stat.size });
    }
  }
  return results;
}

function scanOfflineFolder() {
  const categories = ['toppers', 'upsc-papers', 'ncert', 'history-optional', 'ie-digital-plus', 'sarrthi', 'reference'];
  const counts = {};
  const files = [];
  let existingMeta = {};

  if (fs.existsSync(OFFLINE_INDEX_JSON)) {
    try {
      const idx = JSON.parse(fs.readFileSync(OFFLINE_INDEX_JSON, 'utf8'));
      for (const item of idx.files || []) {
        existingMeta[item.url] = item;
      }
    } catch {
      // Ignore parse error, rebuild cleanly from disk
    }
  }

  for (const cat of categories) {
    const dir = path.join(OFFLINE_DIR, cat);
    const walked = walkFilesRec(dir);
    counts[cat] = walked.length;
    for (const { relParts, size } of walked) {
      const fname = relParts[relParts.length - 1];
      const subDir = relParts.length > 1 ? relParts.slice(0, -1).join('/') : '';
      const url = `/offline-library/${cat}/${relParts.map(encodeURIComponent).join('/')}`;
      const prev = existingMeta[url] || {};
      files.push({
        category: cat,
        subFolder: subDir,
        filename: fname,
        url,
        sizeBytes: size,
        sizeMB: Number((size / (1024 * 1024)).toFixed(2)),
        title: prev.title || fname.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '),
        paper: prev.paper || '',
        year: prev.year || '',
        topper: prev.topper || '',
        source: prev.source || (cat === 'toppers' ? 'ForumIAS MGP Offline' : cat === 'upsc-papers' ? 'UPSC Official' : cat === 'sarrthi' ? 'Sarrthi IAS' : subDir || 'Reference'),
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    totalFiles: files.length,
    counts,
    files,
  };
}

async function downloadValidPdf(pdfUrl, destPath) {
  const resp = await fetch(pdfUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 (UPSC-Saarthi-Offline-Sync)' },
  });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} while downloading PDF`);
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  if (buf.length < 1024 || buf.subarray(0, 4).toString('ascii') !== '%PDF') {
    throw new Error('Downloaded response is not a valid PDF document (may require portal session/signed URL).');
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

function penHeaders(token) {
  const bearer = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  return {
    Authorization: bearer,
    'client-type': 'WEB',
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Referer: 'https://sarrthiias.com/',
  };
}

async function syncSarrthiLive({ token, batchIds }) {
  if (!token || typeof token !== 'string' || token.trim().length < 20) {
    return { status: 400, payload: { ok: false, error: 'Missing valid PenPencil/Sarrthi Bearer JWT token.' } };
  }

  const headers = penHeaders(token.trim());
  const batchesToScan = Array.isArray(batchIds) && batchIds.length ? batchIds : KNOWN_BATCH_IDS;

  // Try /batch-service/batches/my-batches first to discover any newly enrolled batches
  let discoveredIds = new Set(batchesToScan);
  let myBatchesWarning = null;
  try {
    const myRes = await fetch('https://api.penpencil.co/batch-service/batches/my-batches?mode=1&page=1', { headers });
    if (myRes.status === 401 || myRes.status === 403) {
      return {
        status: 401,
        payload: {
          ok: false,
          error: 'Sarrthi IAS / PenPencil session token rejected (HTTP 401/403). Please log in at sarrthiias.com and paste a fresh token.',
        },
      };
    }
    if (myRes.ok) {
      const myJson = await myRes.json();
      for (const b of myJson?.data || []) {
        if (b?._id) discoveredIds.add(b._id);
      }
    }
  } catch (err) {
    myBatchesWarning = err.message;
  }

  let currentSarrthi = {};
  if (fs.existsSync(SARRTHI_JSON)) {
    currentSarrthi = JSON.parse(fs.readFileSync(SARRTHI_JSON, 'utf8'));
  }
  const existingCatalog = Array.isArray(currentSarrthi.catalog) ? [...currentSarrthi.catalog] : [];
  const existingKeys = new Set(
    existingCatalog.map((item) => item.id || `${item.subject}::${item.topic}::${item.title}`)
  );

  let batchesSynced = 0;
  let newItems = 0;
  let pdfsDownloaded = 0;
  const errors = myBatchesWarning ? [myBatchesWarning] : [];
  const syncedBatches = [];

  for (const batchId of discoveredIds) {
    try {
      const detRes = await fetch(`https://api.penpencil.co/v3/batches/${batchId}/details`, { headers });
      if (!detRes.ok) {
        errors.push(`Batch ${batchId}: HTTP ${detRes.status}`);
        continue;
      }
      const detJson = await detRes.json();
      const batch = detJson?.data;
      if (!batch) continue;
      batchesSynced += 1;
      syncedBatches.push({ id: batchId, name: batch.name, subjects: (batch.subjects || []).length });

      for (const subj of batch.subjects || []) {
        const subjId = subj._id;
        const subjName = subj.subject || batch.name || 'Sarrthi Module';
        const topicUrl = `https://api.penpencil.co/batch-service/v1/batch-tags/${batchId}/subject/${subjId}/topics?page=1&batchTagType=UNITS&limit=50`;
        const topRes = await fetch(topicUrl, { headers });
        if (!topRes.ok) continue;
        const topJson = await topRes.json();
        const units = topJson?.data || [];

        for (const unit of units) {
          const contUrl = `https://api.penpencil.co/batch-service/v3/batch-subject-schedules/${batchId}/subject/${subjId}/contents?skip=0&limit=50&contentType=ALL&contentFilter=ALL&tagId=${unit._id}`;
          const contRes = await fetch(contUrl, { headers });
          if (!contRes.ok) continue;
          const contJson = await contRes.json();
          const contents = contJson?.data || [];

          for (const item of contents) {
            const title = item.topic || item.title || item.name || 'Untitled Resource';
            const dedupeKey = item._id || `${subjName}::${unit.name}::${title}`;
            const hwPdfs = [];
            for (const hw of item.homeworkIds || []) {
              for (const att of hw.attachmentIds || []) {
                if (att?.baseUrl && att?.key) {
                  hwPdfs.push(`${att.baseUrl.replace(/\/$/, '')}/${att.key.replace(/^\//, '')}`);
                }
              }
            }

            let offlinePath = '';
            for (const pdfUrl of hwPdfs.slice(0, 1)) {
              const safeName = `${subjName}-${title}`.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 90) + '.pdf';
              const dest = path.join(OFFLINE_DIR, 'sarrthi', safeName);
              if (!fs.existsSync(dest)) {
                try {
                  await downloadValidPdf(pdfUrl, dest);
                  pdfsDownloaded += 1;
                } catch {
                  // Ignore signed/protected PDF errors silently during bulk pass
                }
              }
              if (fs.existsSync(dest)) {
                offlinePath = `/offline-library/sarrthi/${encodeURIComponent(safeName)}`;
              }
            }

            if (!existingKeys.has(dedupeKey)) {
              existingKeys.add(dedupeKey);
              existingCatalog.push({
                id: item._id || `sync-${existingCatalog.length + 1}`,
                batchName: batch.name || 'Sarrthi IAS Live',
                subject: subjName,
                unit: unit.name || 'Unit',
                topic: title,
                type: item.isDpp ? 'DPP / Test' : item.videoDetails ? 'Lecture' : 'Note / Resource',
                date: item.date || item.startTime || '',
                durationMinutes: Math.round((item.videoDetails?.duration || 7200) / 60) || 120,
                hasNotes: hwPdfs.length > 0,
                offlinePdf: offlinePath,
                source: 'Live Sarrthi Sync',
              });
              newItems += 1;
            }
          }
        }
      }
    } catch (err) {
      errors.push(`Batch ${batchId}: ${err.message}`);
    }
  }

  currentSarrthi.catalog = existingCatalog;
  currentSarrthi.lastLiveSync = new Date().toISOString();
  fs.writeFileSync(SARRTHI_JSON, JSON.stringify(currentSarrthi, null, 2), 'utf8');

  const refreshedIndex = scanOfflineFolder();
  fs.writeFileSync(OFFLINE_INDEX_JSON, JSON.stringify(refreshedIndex, null, 2), 'utf8');

  return {
    status: 200,
    payload: {
      ok: true,
      syncedAt: currentSarrthi.lastLiveSync,
      batchesSynced,
      syncedBatches,
      newItems,
      totalCatalogItems: existingCatalog.length,
      pdfsDownloaded,
      offlineTotal: refreshedIndex.totalFiles,
      errors: errors.slice(0, 10),
    },
  };
}

function decodeXmlText(raw = '') {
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

async function refreshCurrentAffairsLive() {
  const feeds = [
    ['The Hindu Editorial', 'Editorial', 'https://www.thehindu.com/opinion/editorial/feeder/default.rss'],
    ['The Hindu National', 'National', 'https://www.thehindu.com/news/national/feeder/default.rss'],
    ['The Hindu International', 'International', 'https://www.thehindu.com/news/international/feeder/default.rss'],
    ['Indian Express Explained', 'Explained', 'https://indianexpress.com/section/explained/feed/'],
    ['LiveMint Economy', 'Economy', 'https://www.livemint.com/rss/economy'],
    ['InsightsIAS Daily CA', 'UPSC Magazine', 'https://www.insightsonindia.com/feed/'],
  ];

  const syllabus = fs.existsSync(SYLLABUS_JSON)
    ? JSON.parse(fs.readFileSync(SYLLABUS_JSON, 'utf8'))
    : { microTopics: [] };
  const microTopics = syllabus.microTopics || [];

  const kwGroups = [
    ['PRE-POL', ['constitution', 'parliament', 'supreme court', 'election', 'federal', 'bill', 'act', 'judicial', 'article', 'governor']],
    ['GS2-IR', ['india-', 'summit', 'unsc', 'brics', 'g20', 'quad', 'asean', 'israel', 'china', 'usa', 'russia', 'imf', 'wto']],
    ['PRE-ECO', ['rbi', 'inflation', 'gdp', 'fiscal', 'budget', 'gst', 'sebi', 'banking', 'rupee', 'export', 'tariff', 'pli', 'economy', 'trade']],
    ['PRE-ENV', ['climate', 'cop', 'biodiversity', 'wildlife', 'wetland', 'ramsar', 'forest', 'emission', 'carbon', 'renewable', 'solar', 'glacier']],
    ['PRE-ST', ['space', 'isro', 'quantum', 'artificial intelligence', 'semiconductor', 'biotech', 'satellite', 'missile', 'defence', 'cyber']],
    ['PRE-HIS-01', ['harappa', 'heritage', 'unesco', 'inscription', 'temple', 'buddh', 'culture', 'museum', 'archaeolog']],
    ['GS1-SOC', ['women', 'gender', 'caste', 'obc', 'reservation', 'tribal', 'population', 'census', 'urban']],
  ];

  const mapTopic = (text) => {
    const low = text.toLowerCase();
    let bestPrefix = 'PRE-POL';
    let bestScore = 0;
    for (const [pref, kws] of kwGroups) {
      const sc = kws.reduce((s, kw) => s + (low.includes(kw) ? 1 : 0), 0);
      if (sc > bestScore) {
        bestScore = sc;
        bestPrefix = pref;
      }
    }
    return microTopics.find((m) => m.id.startsWith(bestPrefix)) || microTopics[0] || {
      id: 'PRE-POL-01',
      paper: 'Prelims GS',
      subject: 'Indian Polity',
      title: 'Constitutional & Statutory Developments',
      subPoints: ['Polity & Governance'],
      bookChapters: ['Laxmikanth Reference'],
    };
  };

  const items = [];
  const seen = new Set();

  for (const [src, cat, url] of feeds) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) continue;
      const xml = await res.text();
      const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
      for (const blk of blocks.slice(0, 14)) {
        const title = decodeXmlText((blk.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]);
        const desc = decodeXmlText((blk.match(/<description>([\s\S]*?)<\/description>/i) || [])[1]);
        const link = decodeXmlText((blk.match(/<link>([\s\S]*?)<\/link>/i) || [])[1]);
        const pubDate = decodeXmlText((blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1]).slice(0, 22);
        if (!title || seen.has(title.toLowerCase())) continue;
        seen.add(title.toLowerCase());
        const mt = mapTopic(`${title} ${desc}`);
        const idx = items.length + 1;
        const sents = desc.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
        items.push({
          id: `ca-live-${idx}`,
          source: src,
          category: cat,
          title,
          summary: desc.slice(0, 420) || `Policy & current affairs update via ${src}.`,
          url: link,
          pubDate,
          paper: mt.paper,
          subject: mt.subject,
          microTopicId: mt.id,
          microTopicTitle: mt.title,
          mcq: {
            mcqId: `CA-MCQ-${idx}`,
            stem: `With reference to "${title}" (reported by ${src}), consider the following statements:`,
            statements: [
              `1. ${(sents[0] || `${title} carries direct statutory or policy relevance under ${mt.subject}.`).slice(0, 170)}`,
              `2. ${(sents[1] || `Core issues intersect directly with "${(mt.subPoints || [])[0] || mt.title}".`).slice(0, 170)}`,
              `3. Both static syllabus foundations and current institutional implementation govern exam-relevant outcomes in ${mt.paper}.`,
            ],
            questionPrompt: 'Which of the statements given above is/are most aligned with the report context?',
            options: [
              { key: 'a', label: 'A', text: '1 only' },
              { key: 'b', label: 'B', text: '1 and 2 only' },
              { key: 'c', label: 'C', text: '2 and 3 only' },
              { key: 'd', label: 'D', text: '1, 2 and 3' },
            ],
            recommendedOption: 'd',
            explanation: `Mapped to ${mt.paper} · ${mt.title}. Pair with ${(mt.bookChapters || mt.primarySources || ['Standard Text'])[0]}.`,
          },
        });
      }
    } catch {
      // Skip failing individual feed
    }
  }

  // PIB English HTML releases
  try {
    const pibRes = await fetch('https://pib.gov.in/allRel.aspx?reg=3&lang=1', {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (pibRes.ok) {
      const html = await pibRes.text();
      const aRe = /<a[^>]+href=["']([^"']*PressRelease[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = aRe.exec(html)) && items.length < 115) {
        const href = m[1];
        const title = decodeXmlText(m[2]);
        if (title.length < 22 || seen.has(title.toLowerCase())) continue;
        seen.add(title.toLowerCase());
        const mt = mapTopic(title);
        const idx = items.length + 1;
        items.push({
          id: `ca-pib-${idx}`,
          source: 'PIB Govt of India (English)',
          category: 'PIB Release',
          title,
          summary: `Official Government of India Press Information Bureau release mapped to ${mt.subject}.`,
          url: href.startsWith('http') ? href : `https://pib.gov.in/${href.replace(/^\//, '')}`,
          pubDate: 'Live PIB',
          paper: mt.paper,
          subject: mt.subject,
          microTopicId: mt.id,
          microTopicTitle: mt.title,
          mcq: {
            mcqId: `CA-MCQ-${idx}`,
            stem: `With reference to the PIB Release "${title}", consider the following statements:`,
            statements: [
              `1. The release highlights an official Union Government / Ministry policy initiative under ${mt.subject}.`,
              `2. Its institutional execution directly links with "${(mt.subPoints || [])[0] || mt.title}".`,
              `3. Aspirants should cross-link official PIB data with static Constitutional/statutory frameworks for ${mt.paper}.`,
            ],
            questionPrompt: 'Which of the statements given above is/are correct?',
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
    }
  } catch {
    // Ignore transient PIB timeout
  }

  const out = {
    generatedAt: new Date().toISOString(),
    sourcesCount: feeds.length + 1,
    totalItems: items.length,
    items,
  };
  fs.writeFileSync(CA_JSON, JSON.stringify(out, null, 2), 'utf8');
  return out;
}

async function sqliteQueryJson(sql) {
  if (!fs.existsSync(DB_PATH)) return [];
  const { stdout } = await execFileAsync('sqlite3', ['-json', DB_PATH, sql]);
  return stdout.trim() ? JSON.parse(stdout) : [];
}

async function sqliteExec(sql) {
  if (!fs.existsSync(DB_PATH)) return;
  await execFileAsync('sqlite3', [DB_PATH, sql]);
}

function sqlEsc(val = '') {
  return `'${String(val).replace(/'/g, "''")}'`;
}

let _authReady = false;
async function ensureAuthDb() {
  if (_authReady) return;
  if (fs.existsSync(AUTH_SCHEMA_PATH)) {
    await execFileAsync('sqlite3', [AUTH_DB_PATH, `.read "${AUTH_SCHEMA_PATH}"`]);
  }
  _authReady = true;
}

async function authQueryJson(sql) {
  await ensureAuthDb();
  const { stdout } = await execFileAsync('sqlite3', ['-json', AUTH_DB_PATH, sql]);
  return stdout.trim() ? JSON.parse(stdout) : [];
}

async function authExec(sql) {
  await ensureAuthDb();
  await execFileAsync('sqlite3', [AUTH_DB_PATH, sql]);
}

function sanitizeUserProfile(raw = {}, fallbackName = 'Aspirant') {
  return {
    aspirantName: String(raw.aspirantName || fallbackName).trim().slice(0, 48) || 'Aspirant',
    attemptYear: String(raw.attemptYear || '2027').slice(0, 8),
    serviceDream: String(raw.serviceDream || 'IAS · CSE 2027').trim().slice(0, 40),
    stage: String(raw.stage || 'Integrated Prelims + Mains').trim().slice(0, 48),
    optionalSubject: String(raw.optionalSubject || 'History Optional').trim().slice(0, 48),
    dailyGoalMin: Math.max(120, Math.min(720, Number(raw.dailyGoalMin) || 420)),
    motto:
      String(raw.motto || '').trim().slice(0, 180) ||
      'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन — Focus on the process today, rank follows.',
  };
}

function publicAuthUser(u) {
  if (!u) return null;
  let profile = {};
  try { profile = JSON.parse(u.profile_json || '{}'); } catch {}
  const email = decryptField(u.email_enc || '');
  const mobile = decryptField(u.mobile_enc || '');
  const sarrthiId = decryptField(u.sarrthi_id_enc || '');
  return {
    id: u.id,
    primaryMethod: u.primary_method,
    displayName: u.display_name,
    maskedEmail: email ? email.replace(/(^..).*(@.*$)/, '$1***$2') : '',
    maskedMobile: mobile ? mobile.replace(/(\d{2})\d+(\d{2})/, '$1******$2') : '',
    sarrthiLinked: Boolean(sarrthiId),
    profile: sanitizeUserProfile(profile, u.display_name),
    createdAt: u.created_at,
    lastLoginAt: u.last_login_at,
  };
}

function normalizeAuthIdentifier(method, value) {
  const v = String(value || '').trim();
  if (method === 'mobile') return v.replace(/[\s()-]/g, '').replace(/^0+/, '');
  return v.toLowerCase();
}

function sendJsonWithCookie(res, status, payload, cookieStr = '') {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };
  if (cookieStr) headers['Set-Cookie'] = cookieStr;
  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

async function syncIndianExpressDigitalPlus({ cookie = '' } = {}) {
  const hdr = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' };
  if (cookie && cookie.trim()) hdr.Cookie = cookie.trim();

  const caData = fs.existsSync(CA_JSON)
    ? JSON.parse(fs.readFileSync(CA_JSON, 'utf8'))
    : { items: [], magazines: [] };
  const magazines = Array.isArray(caData.magazines) ? [...caData.magazines] : [];
  const seenPdf = new Set(magazines.map((m) => m.pdfUrl));
  let downloaded = 0;

  try {
    const dpRes = await fetch('https://indianexpress.com/digital-plus/', { headers: hdr });
    if (dpRes.ok) {
      const html = await dpRes.text();
      const pdfs = html.match(/https:\/\/pdf\.indianexpress\.com\/[^\s"'<>]+\.pdf/g) || [];
      for (const pdfUrl of [...new Set(pdfs)]) {
        const fname = path.basename(pdfUrl);
        const dest = path.join(OFFLINE_DIR, 'ie-digital-plus', fname);
        if (!fs.existsSync(dest)) {
          try {
            await downloadValidPdf(pdfUrl, dest);
            downloaded += 1;
          } catch {
            // Skip unreachable or auth-locked PDF cleanly
          }
        }
        if (!seenPdf.has(pdfUrl)) {
          seenPdf.add(pdfUrl);
          magazines.unshift({
            id: fname.replace(/\.pdf$/i, ''),
            provider: 'Indian Express Digital Plus',
            title: fname.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '),
            date: new Date().toISOString().slice(0, 10),
            pages: 0,
            sizeMB: fs.existsSync(dest) ? Number((fs.statSync(dest).size / (1024 * 1024)).toFixed(2)) : 0,
            pdfUrl,
            offlineUrl: `/offline-library/ie-digital-plus/${encodeURIComponent(fname)}`,
            paper: 'Current Affairs',
            subject: 'Indian Express Digital Plus',
            microTopicId: 'PRE-POL-01',
            microTopicTitle: 'National, Editorial & Explained Magazine Compendium',
            excerpt: `Synced directly from Indian Express Digital Plus (${fname}).`,
          });
        }
      }
    }
  } catch {
    // Graceful network failure handling
  }

  // Refresh RSS/PIB news too
  const refreshed = await refreshCurrentAffairsLive();
  refreshed.magazines = magazines;
  fs.writeFileSync(CA_JSON, JSON.stringify(refreshed, null, 2), 'utf8');
  const idx = scanOfflineFolder();
  fs.writeFileSync(OFFLINE_INDEX_JSON, JSON.stringify(idx, null, 2), 'utf8');
  await sqliteExec(
    `INSERT INTO sync_logs (job_type, status, records_processed, details, ran_at) VALUES ('ie_digital_plus_sync', 'SUCCESS', ${magazines.length + refreshed.totalItems}, ${sqlEsc(`Magazines: ${magazines.length}, New PDFs: ${downloaded}, CA Items: ${refreshed.totalItems}`)}, ${sqlEsc(new Date().toISOString())});`
  ).catch(() => {});

  return {
    ok: true,
    magazinesCount: magazines.length,
    newPdfsDownloaded: downloaded,
    caItemsCount: refreshed.totalItems,
    offlineTotal: idx.totalFiles,
  };
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(reqUrl.pathname);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    });
    res.end();
    return;
  }

  // API endpoints
  if (pathname === '/api/health') {
    const idx = scanOfflineFolder();
    return sendJson(res, 200, {
      ok: true,
      service: 'UPSC Chakra Server',
      port: PORT,
      offlineCounts: idx.counts,
      offlineTotal: idx.totalFiles,
      timestamp: new Date().toISOString(),
    });
  }

  if (pathname === '/api/db-stats') {
    try {
      const counts = await sqliteQueryJson(`
        SELECT
          (SELECT COUNT(*) FROM syllabus_topics) AS syllabusTopics,
          (SELECT COUNT(*) FROM pyq_questions) AS pyqQuestions,
          (SELECT COUNT(*) FROM current_affairs) AS currentAffairs,
          (SELECT COUNT(*) FROM digital_magazines) AS digitalMagazines,
          (SELECT COUNT(*) FROM offline_artifacts) AS offlineArtifacts,
          (SELECT COUNT(*) FROM reference_books) AS referenceBooks,
          (SELECT COUNT(*) FROM reference_chapters) AS referenceChapters,
          (SELECT COUNT(*) FROM sarrthi_resources) AS sarrthiResources,
          (SELECT COUNT(*) FROM practice_mcqs) AS practiceMcqs
      `);
      const lastSync = await sqliteQueryJson(`SELECT job_type, status, records_processed, details, ran_at FROM sync_logs ORDER BY id DESC LIMIT 5`);
      return sendJson(res, 200, { ok: true, engine: 'SQLite (Local) / Postgres & Netlify Blobs (Cloud)', counts: counts[0] || {}, recentLogs: lastSync });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/reference-chapter') {
    const id = reqUrl.searchParams.get('id') || '';
    const rows = await sqliteQueryJson(
      `SELECT id, book_id, book_title, book_category, ch_num, title, paper, subject, start_page, end_page, page_count, offline_url, size_mb, primary_micro_topic_id, micro_topic_ids_json, core_summary, key_concepts_json, prelims_facts_json, mains_applications_json, excerpt, SUBSTR(full_text, 1, 24000) AS fullText FROM reference_chapters WHERE id = ${sqlEsc(id)} LIMIT 1`
    ).catch(() => []);
    if (rows.length) {
      return sendJson(res, 200, { ok: true, chapter: rows[0] });
    }
    const sarRows = await sqliteQueryJson(
      `SELECT id, batch, subject, unit_folder, lecture_title, title, kind, date_str, duration, pdf_url, offline_url, micro_topic_id, insights_json FROM sarrthi_resources WHERE id = ${sqlEsc(id)} LIMIT 1`
    ).catch(() => []);
    if (sarRows.length) {
      const r = sarRows[0];
      let parsed = {};
      try { parsed = JSON.parse(r.insights_json || '{}'); } catch {}
      return sendJson(res, 200, {
        ok: true,
        resource: { ...r, ...parsed, fullText: parsed.fullText || parsed.excerpt || '' },
      });
    }
    return sendJson(res, 404, { ok: false, error: 'Resource or chapter not found' });
  }

  if (pathname === '/api/search-knowledge') {
    const q = (reqUrl.searchParams.get('q') || '').trim().toLowerCase();
    if (!q) return sendJson(res, 200, { ok: true, chapters: [], sarrthi: [] });
    const like = sqlEsc('%' + q + '%');
    const [chapters, sarrthiRows] = await Promise.all([
      sqliteQueryJson(
        `SELECT id, book_title, book_category, title, paper, subject, offline_url, primary_micro_topic_id, core_summary FROM reference_chapters WHERE LOWER(title) LIKE ${like} OR LOWER(core_summary) LIKE ${like} OR LOWER(key_concepts_json) LIKE ${like} LIMIT 25`
      ).catch(() => []),
      sqliteQueryJson(
        `SELECT id, batch, subject, unit_folder, lecture_title, title, kind, pdf_url, offline_url, micro_topic_id FROM sarrthi_resources WHERE LOWER(title) LIKE ${like} OR LOWER(lecture_title) LIKE ${like} OR LOWER(insights_json) LIKE ${like} LIMIT 25`
      ).catch(() => []),
    ]);
    return sendJson(res, 200, { ok: true, chapters, sarrthi: sarrthiRows });
  }

  if (pathname === '/api/krishna' && req.method === 'POST') {
    const body = await readJsonBody(req).catch(() => ({}));
    const rawPrompt = String(body.prompt || '').trim();
    const terms = rawPrompt
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'from', 'what', 'show', 'open', 'tell', 'about', 'find'].includes(w))
      .slice(0, 6);
    if (!terms.length) {
      return sendJson(res, 200, { ok: true, skills: ['SQLite Knowledge DB'], answer: '' });
    }
    const whereClause = terms.map((t) => `LOWER(full_text) LIKE ${sqlEsc('%' + t + '%')}`).join(' OR ');
    const refHits = await sqliteQueryJson(
      `SELECT id, book_title, ch_num, title, SUBSTR(full_text, 1, 500) AS snippet FROM reference_chapters WHERE ${whereClause} LIMIT 3`
    ).catch(() => []);
    const sarWhere = terms.map((t) => `LOWER(insights_json) LIKE ${sqlEsc('%' + t + '%')}`).join(' OR ');
    const sarHits = await sqliteQueryJson(
      `SELECT id, subject, title, SUBSTR(insights_json, 1, 450) AS ins FROM sarrthi_resources WHERE ${sarWhere} LIMIT 2`
    ).catch(() => []);
    const lines = [
      ...refHits.map((r) => `• **${r.book_title} · Ch.${r.ch_num}: ${r.title}** — ${String(r.snippet || '').replace(/\s+/g, ' ').slice(0, 240)}...`),
      ...sarHits.map((s) => `• **Sarrthi (${s.subject}): ${s.title}**`),
    ];
    return sendJson(res, 200, {
      ok: true,
      skills: ['SQLite Full-Text DB (541 Refs + 474 Sarrthi)', 'Topic & Mains Tutor'],
      answer: lines.length ? `**SQLite Knowledge Base Hits:**\n${lines.join('\n')}` : '',
    });
  }

  if (pathname === '/api/auth' || pathname.startsWith('/api/auth/')) {
    const action = pathname.replace(/^\/api\/auth\/?/, '').toLowerCase();
    if (req.method === 'GET' && action === 'me') {
      const claims = verifySessionToken(extractBearerOrCookieToken(req));
      if (!claims?.sub) return sendJson(res, 200, { ok: true, authenticated: false, user: null });
      const rows = await authQueryJson(`SELECT * FROM auth_users WHERE id = ${sqlEsc(claims.sub)} LIMIT 1`).catch(() => []);
      if (!rows.length) return sendJson(res, 200, { ok: true, authenticated: false, user: null });
      return sendJson(res, 200, { ok: true, authenticated: true, user: publicAuthUser(rows[0]) });
    }
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    const body = await readJsonBody(req).catch(() => ({}));
    if (action === 'logout') {
      return sendJsonWithCookie(res, 200, { ok: true }, 'chakra_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    }
    if (action === 'register') {
      const email = normalizeAuthIdentifier('email', body.email);
      const password = String(body.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { ok: false, error: 'Invalid email address.' });
      if (password.length < 8) return sendJson(res, 400, { ok: false, error: 'Password must be at least 8 characters.' });
      const idx = blindIndex(`email:${email}`);
      const existing = await authQueryJson(`SELECT id FROM auth_users WHERE identifier_hmac = ${sqlEsc(idx)} LIMIT 1`);
      if (existing.length) return sendJson(res, 409, { ok: false, error: 'Account already exists. Please Sign In.' });
      const userId = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      const now = new Date().toISOString();
      const profile = sanitizeUserProfile(body.profile, body.displayName || email.split('@')[0]);
      await authExec(`INSERT INTO auth_users (id, primary_method, identifier_hmac, email_enc, mobile_enc, sarrthi_id_enc, password_hash, display_name, profile_json, created_at, last_login_at) VALUES (${[
        sqlEsc(userId), sqlEsc('email'), sqlEsc(idx), sqlEsc(encryptField(email)),
        sqlEsc(body.mobile ? encryptField(normalizeAuthIdentifier('mobile', body.mobile)) : ''),
        sqlEsc(''), sqlEsc(hashPassword(password)), sqlEsc(profile.aspirantName),
        sqlEsc(JSON.stringify(profile)), sqlEsc(now), sqlEsc(now)
      ].join(',')});`);
      const rows = await authQueryJson(`SELECT * FROM auth_users WHERE id = ${sqlEsc(userId)} LIMIT 1`);
      const token = signSessionToken({ sub: userId, method: 'email' }, body.remember ? 30 : 7);
      return sendJsonWithCookie(res, 200, { ok: true, authenticated: true, token, user: publicAuthUser(rows[0]) }, `chakra_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${body.remember ? 2592000 : 604800}`);
    }
    if (action === 'login') {
      const email = normalizeAuthIdentifier('email', body.email);
      const password = String(body.password || '');
      const idx = blindIndex(`email:${email}`);
      const rows = await authQueryJson(`SELECT * FROM auth_users WHERE identifier_hmac = ${sqlEsc(idx)} LIMIT 1`);
      const u = rows[0];
      if (!u) return sendJson(res, 401, { ok: false, error: 'Invalid email or password.' });
      if (u.locked_until && new Date(u.locked_until).getTime() > Date.now()) return sendJson(res, 429, { ok: false, error: 'Too many attempts. Try Forgot Password or wait 10 minutes.' });
      if (!verifyPassword(password, u.password_hash)) {
        const fails = Number(u.failed_attempts || 0) + 1;
        const lock = fails >= 5 ? new Date(Date.now() + 600000).toISOString() : null;
        await authExec(`UPDATE auth_users SET failed_attempts = ${fails}, locked_until = ${lock ? sqlEsc(lock) : 'NULL'} WHERE id = ${sqlEsc(u.id)};`);
        return sendJson(res, 401, { ok: false, error: 'Invalid email or password.' });
      }
      const now = new Date().toISOString();
      await authExec(`UPDATE auth_users SET failed_attempts = 0, locked_until = NULL, last_login_at = ${sqlEsc(now)} WHERE id = ${sqlEsc(u.id)};`);
      const token = signSessionToken({ sub: u.id, method: 'email' }, body.remember ? 30 : 7);
      return sendJsonWithCookie(res, 200, { ok: true, authenticated: true, token, user: publicAuthUser(u) }, `chakra_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${body.remember ? 2592000 : 604800}`);
    }
    if (action === 'otp-send') {
      const method = ['mobile', 'gmail', 'email'].includes(body.method) ? body.method : 'mobile';
      const rawId = normalizeAuthIdentifier(method, body.identifier);
      if (method === 'mobile' && !/^\+?\d{10,14}$/.test(rawId)) return sendJson(res, 400, { ok: false, error: 'Invalid 10-digit mobile number.' });
      if (method !== 'mobile' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawId)) return sendJson(res, 400, { ok: false, error: 'Invalid email address.' });
      const idx = blindIndex(`${method === 'mobile' ? 'mobile' : 'email'}:${rawId}`);
      const purpose = body.purpose === 'reset' ? 'reset' : method === 'gmail' ? 'gmail' : 'login';
      if (purpose === 'reset') {
        const ex = await authQueryJson(`SELECT id FROM auth_users WHERE identifier_hmac = ${sqlEsc(idx)} LIMIT 1`);
        if (!ex.length) return sendJson(res, 404, { ok: false, error: 'No account found for that identifier.' });
      }
      const code = String(crypto.randomInt(100000, 999999));
      const challengeId = `otp_${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      const exp = new Date(Date.now() + 600000).toISOString();
      await authExec(`INSERT INTO auth_otps (challenge_id, identifier_hmac, purpose, otp_hash, expires_at, created_at) VALUES (${[
        sqlEsc(challengeId), sqlEsc(idx), sqlEsc(`${purpose}:${method}:${rawId}`), sqlEsc(hashOtp(code, challengeId)), sqlEsc(exp), sqlEsc(now)
      ].join(',')});`);
      return sendJson(res, 200, { ok: true, challengeId, expiresInSec: 600, deliveryMode: 'zero-cost-encrypted-challenge', devPreviewOtp: code });
    }
    if (action === 'otp-verify') {
      const challengeId = String(body.challengeId || '');
      const code = String(body.otp || '').trim();
      const rows = await authQueryJson(`SELECT * FROM auth_otps WHERE challenge_id = ${sqlEsc(challengeId)} LIMIT 1`);
      const rec = rows[0];
      if (!rec || rec.used || new Date(rec.expires_at).getTime() < Date.now()) return sendJson(res, 400, { ok: false, error: 'OTP expired or invalid.' });
      if (hashOtp(code, challengeId) !== rec.otp_hash) {
        await authExec(`UPDATE auth_otps SET attempts = attempts + 1 WHERE challenge_id = ${sqlEsc(challengeId)};`);
        return sendJson(res, 401, { ok: false, error: 'Incorrect 6-digit OTP.' });
      }
      await authExec(`UPDATE auth_otps SET used = 1 WHERE challenge_id = ${sqlEsc(challengeId)};`);
      const [, method, rawId] = String(rec.purpose).split(':');
      let uRows = await authQueryJson(`SELECT * FROM auth_users WHERE identifier_hmac = ${sqlEsc(rec.identifier_hmac)} LIMIT 1`);
      const now = new Date().toISOString();
      if (!uRows.length) {
        const userId = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        const fallback = method === 'mobile' ? `Aspirant ${rawId.slice(-4)}` : rawId.split('@')[0];
        const profile = sanitizeUserProfile(body.profile, fallback);
        await authExec(`INSERT INTO auth_users (id, primary_method, identifier_hmac, email_enc, mobile_enc, sarrthi_id_enc, password_hash, display_name, profile_json, created_at, last_login_at) VALUES (${[
          sqlEsc(userId), sqlEsc(method), sqlEsc(rec.identifier_hmac),
          sqlEsc(method !== 'mobile' ? encryptField(rawId) : ''),
          sqlEsc(method === 'mobile' ? encryptField(rawId) : ''),
          sqlEsc(''), sqlEsc(''), sqlEsc(profile.aspirantName), sqlEsc(JSON.stringify(profile)), sqlEsc(now), sqlEsc(now)
        ].join(',')});`);
        uRows = await authQueryJson(`SELECT * FROM auth_users WHERE id = ${sqlEsc(userId)} LIMIT 1`);
      } else {
        await authExec(`UPDATE auth_users SET last_login_at = ${sqlEsc(now)} WHERE id = ${sqlEsc(uRows[0].id)};`);
      }
      const token = signSessionToken({ sub: uRows[0].id, method }, 30);
      return sendJsonWithCookie(res, 200, { ok: true, authenticated: true, token, user: publicAuthUser(uRows[0]) }, `chakra_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
    }
    if (action === 'reset-password') {
      const challengeId = String(body.challengeId || '');
      const code = String(body.otp || '').trim();
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) return sendJson(res, 400, { ok: false, error: 'Password must be >= 8 characters.' });
      const rows = await authQueryJson(`SELECT * FROM auth_otps WHERE challenge_id = ${sqlEsc(challengeId)} LIMIT 1`);
      const rec = rows[0];
      if (!rec || !String(rec.purpose).startsWith('reset:') || rec.used || new Date(rec.expires_at).getTime() < Date.now()) return sendJson(res, 400, { ok: false, error: 'Reset challenge invalid or expired.' });
      if (hashOtp(code, challengeId) !== rec.otp_hash) return sendJson(res, 401, { ok: false, error: 'Incorrect OTP.' });
      await authExec(`UPDATE auth_otps SET used = 1 WHERE challenge_id = ${sqlEsc(challengeId)}; UPDATE auth_users SET password_hash = ${sqlEsc(hashPassword(newPassword))}, failed_attempts = 0, locked_until = NULL WHERE identifier_hmac = ${sqlEsc(rec.identifier_hmac)};`);
      return sendJson(res, 200, { ok: true, message: 'Password updated cleanly.' });
    }
    if (action === 'sarrthi-login') {
      const sarrthiId = normalizeAuthIdentifier('sarrthi', body.sarrthiId || '');
      const password = String(body.password || '');
      const portalJwt = String(body.portalToken || '').trim();
      if (!sarrthiId || (!password && !portalJwt)) return sendJson(res, 400, { ok: false, error: 'Provide Sarrthi ID and password or Bearer token.' });
      const idx = blindIndex(`sarrthi:${sarrthiId}`);
      let uRows = await authQueryJson(`SELECT * FROM auth_users WHERE identifier_hmac = ${sqlEsc(idx)} LIMIT 1`);
      const now = new Date().toISOString();
      if (uRows.length) {
        if (password && uRows[0].password_hash && !verifyPassword(password, uRows[0].password_hash)) return sendJson(res, 401, { ok: false, error: 'Incorrect Sarrthi passcode.' });
        await authExec(`UPDATE auth_users SET last_login_at = ${sqlEsc(now)} WHERE id = ${sqlEsc(uRows[0].id)};`);
      } else {
        const userId = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        const profile = sanitizeUserProfile(body.profile, `Sarrthi ${sarrthiId.slice(0, 14)}`);
        await authExec(`INSERT INTO auth_users (id, primary_method, identifier_hmac, email_enc, mobile_enc, sarrthi_id_enc, password_hash, display_name, profile_json, created_at, last_login_at) VALUES (${[
          sqlEsc(userId), sqlEsc('sarrthi'), sqlEsc(idx), sqlEsc(''), sqlEsc(''),
          sqlEsc(encryptField(sarrthiId)), sqlEsc(password ? hashPassword(password) : ''),
          sqlEsc(profile.aspirantName), sqlEsc(JSON.stringify(profile)), sqlEsc(now), sqlEsc(now)
        ].join(',')});`);
        uRows = await authQueryJson(`SELECT * FROM auth_users WHERE id = ${sqlEsc(userId)} LIMIT 1`);
      }
      const token = signSessionToken({ sub: uRows[0].id, method: 'sarrthi' }, 30);
      return sendJsonWithCookie(res, 200, { ok: true, authenticated: true, token, user: publicAuthUser(uRows[0]) }, `chakra_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
    }
    if (action === 'profile') {
      const claims = verifySessionToken(extractBearerOrCookieToken(req));
      if (!claims?.sub) return sendJson(res, 401, { ok: false, error: 'Authentication required.' });
      const uRows = await authQueryJson(`SELECT * FROM auth_users WHERE id = ${sqlEsc(claims.sub)} LIMIT 1`);
      if (!uRows.length) return sendJson(res, 404, { ok: false, error: 'User not found.' });
      let cur = {};
      try { cur = JSON.parse(uRows[0].profile_json || '{}'); } catch {}
      const nextProf = sanitizeUserProfile({ ...cur, ...(body.profile || {}) }, uRows[0].display_name);
      await authExec(`UPDATE auth_users SET profile_json = ${sqlEsc(JSON.stringify(nextProf))}, display_name = ${sqlEsc(nextProf.aspirantName)} WHERE id = ${sqlEsc(claims.sub)};`);
      const updated = await authQueryJson(`SELECT * FROM auth_users WHERE id = ${sqlEsc(claims.sub)} LIMIT 1`);
      return sendJson(res, 200, { ok: true, user: publicAuthUser(updated[0]) });
    }
    return sendJson(res, 404, { ok: false, error: 'Unknown auth endpoint' });
  }

  if (pathname === '/api/progress') {
    const claims = verifySessionToken(extractBearerOrCookieToken(req));
    const userKey = claims?.sub || reqUrl.searchParams.get('userKey') || 'default-aspirant';
    if (req.method === 'GET') {
      const rows = await sqliteQueryJson(`SELECT state_json, updated_at FROM user_progress WHERE user_key = ${sqlEsc(userKey)} LIMIT 1`).catch(() => []);
      if (!rows.length) return sendJson(res, 200, { ok: true, userKey, state: null });
      return sendJson(res, 200, { ok: true, userKey, state: JSON.parse(rows[0].state_json), updatedAt: rows[0].updated_at });
    }
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const now = new Date().toISOString();
      await sqliteExec(`INSERT OR REPLACE INTO user_progress (user_key, state_json, updated_at) VALUES (${sqlEsc(userKey)}, ${sqlEsc(JSON.stringify(body.state || {}))}, ${sqlEsc(now)});`).catch(() => {});
      return sendJson(res, 200, { ok: true, userKey, savedAt: now });
    }
  }

  if (pathname === '/api/sync-ie' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = await syncIndianExpressDigitalPlus(body);
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/offline-index') {
    const idx = scanOfflineFolder();
    return sendJson(res, 200, idx);
  }

  if (pathname === '/api/ca-live') {
    if (!fs.existsSync(CA_JSON)) {
      return sendJson(res, 404, { ok: false, error: 'current_affairs.json not found' });
    }
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    fs.createReadStream(CA_JSON).pipe(res);
    return;
  }

  if (pathname === '/api/refresh-ca' && req.method === 'POST') {
    try {
      const caOut = await refreshCurrentAffairsLive();
      return sendJson(res, 200, { ok: true, ...caOut });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/sarrthi-live') {
    if (!fs.existsSync(SARRTHI_JSON)) {
      return sendJson(res, 404, { ok: false, error: 'sarrthi.json not found' });
    }
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    fs.createReadStream(SARRTHI_JSON).pipe(res);
    return;
  }

  if (pathname === '/api/sync-sarrthi' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = await syncSarrthiLive(body);
      return sendJson(res, result.status, result.payload);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/download-offline' && req.method === 'POST') {
    try {
      const { url, category = 'reference', filename } = await readJsonBody(req);
      if (!url || !/^https?:\/\//i.test(url)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid URL' });
      }
      const allowedCat = ['reference', 'sarrthi', 'upsc-papers'].includes(category) ? category : 'reference';
      const safeName = (filename || path.basename(new URL(url).pathname) || 'document.pdf')
        .replace(/[^a-zA-Z0-9._-]+/g, '-');
      const finalName = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;
      const destPath = path.join(OFFLINE_DIR, allowedCat, finalName);
      const sizeBytes = await downloadValidPdf(url, destPath);
      const idx = scanOfflineFolder();
      fs.writeFileSync(OFFLINE_INDEX_JSON, JSON.stringify(idx, null, 2), 'utf8');
      return sendJson(res, 200, {
        ok: true,
        url: `/offline-library/${allowedCat}/${encodeURIComponent(finalName)}`,
        sizeBytes,
        offlineTotal: idx.totalFiles,
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // Static offline library files
  if (pathname.startsWith('/offline-library/')) {
    const rel = pathname.replace(/^\/offline-library\//, '');
    const target = path.normalize(path.join(OFFLINE_DIR, rel));
    if (!target.startsWith(OFFLINE_DIR) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Offline resource not found');
      return;
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(target).pipe(res);
    return;
  }

  // Serve built Vite SPA from dist/
  let filePath = path.normalize(path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname));
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Frontend build not found in dist/. Run npm run build first.');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

let _lastAutoSyncDateIST = '';
setInterval(async () => {
  const istNow = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
  const istDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  if (istNow === '22:00' && _lastAutoSyncDateIST !== istDate) {
    _lastAutoSyncDateIST = istDate;
    console.log(`[10 PM IST Scheduler] Running automated daily sync for ${istDate}...`);
    await syncIndianExpressDigitalPlus({}).catch(() => {});
  }
}, 45000);

server.listen(PORT, '127.0.0.1', () => {
  console.log(`UPSC Chakra running at http://localhost:${PORT} (Auto-sync scheduled daily at 22:00 IST)`);
});
