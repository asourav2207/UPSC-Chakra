#!/usr/bin/env node
/**
 * Binds uploaded Google Drive file URLs from /tmp/gdrive_upload_manifest.json into:
 *   - src/data/reference_books.json (full books + all 541 split chapters)
 *   - src/data/topic_discussions.json
 *   - src/data/history_optional.json
 *   - src/data/offline_library.json
 *   - db/upsc_chakra.db (offline_artifacts)
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const DB_PATH = path.join(ROOT, 'db', 'upsc_chakra.db');
const MANIFEST_PATH = '/tmp/gdrive_upload_manifest.json';

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sqlEsc = (v) => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);

if (!fs.existsSync(MANIFEST_PATH)) {
  console.error('Missing /tmp/gdrive_upload_manifest.json');
  process.exit(1);
}

const manifest = readJson(MANIFEST_PATH);
const byKey = manifest.files || {};

// Build basename fallback lookup as well
const byBasename = new Map();
for (const [k, info] of Object.entries(byKey)) {
  if (!k.startsWith('fullbook::')) {
    byBasename.set(path.basename(k), info);
  }
}

function findDriveEntry(localUrlOrPath) {
  if (!localUrlOrPath) return null;
  if (byKey[localUrlOrPath]) return byKey[localUrlOrPath];
  const decoded = decodeURIComponent(localUrlOrPath);
  if (byKey[decoded]) return byKey[decoded];
  const base = path.basename(decoded);
  return byBasename.get(base) || null;
}

// 1. Update src/data/reference_books.json
const refBooks = readJson(path.join(ROOT, 'src/data/reference_books.json'));
let refChaptersBound = 0;
let fullBooksBound = 0;
for (const b of refBooks.books || []) {
  const fullEntry = byKey[`fullbook::${b.bookId}`];
  if (fullEntry?.remoteUrl) {
    b.cloudUrl = fullEntry.remoteUrl;
    b.driveId = fullEntry.driveId;
    fullBooksBound++;
  }
}
for (const ch of refBooks.chapters || []) {
  const entry = findDriveEntry(ch.offlineUrl);
  if (entry?.remoteUrl) {
    ch.portalUrl = entry.remoteUrl;
    ch.remoteUrl = entry.remoteUrl;
    ch.driveId = entry.driveId;
    refChaptersBound++;
  }
}
fs.writeFileSync(path.join(ROOT, 'src/data/reference_books.json'), JSON.stringify(refBooks, null, 2));
console.log(`Bound reference_books.json: fullBooks=${fullBooksBound}/${refBooks.books.length}, chapters=${refChaptersBound}/${refBooks.chapters.length}`);

// Build quick chapter ID lookup for topic_discussions enrichment
const refById = new Map((refBooks.chapters || []).map((c) => [c.id, c]));

// 2. Update src/data/topic_discussions.json
const td = readJson(path.join(ROOT, 'src/data/topic_discussions.json'));
let tdUpdated = 0;
for (const t of td.topics || []) {
  for (const rc of t.referenceChapters || []) {
    const ch = refById.get(rc.id);
    if (ch?.portalUrl) {
      rc.portalUrl = ch.portalUrl;
      rc.remoteUrl = ch.remoteUrl;
      tdUpdated++;
    }
  }
  for (const nc of t.ncertExtracts || []) {
    const entry = findDriveEntry(nc.offlineUrl);
    if (entry?.remoteUrl) {
      nc.portalUrl = entry.remoteUrl;
      nc.remoteUrl = entry.remoteUrl;
    }
  }
  for (const tc of t.topperCopies || []) {
    const entry = findDriveEntry(tc.url);
    if (entry?.remoteUrl) tc.remoteUrl = entry.remoteUrl;
  }
}
fs.writeFileSync(path.join(ROOT, 'src/data/topic_discussions.json'), JSON.stringify(td, null, 2));
console.log(`Bound topic_discussions.json referenceChapters=${tdUpdated}.`);

// 3. Update src/data/history_optional.json
const ho = readJson(path.join(ROOT, 'src/data/history_optional.json'));
for (const p of ho.papers || []) {
  const entry = findDriveEntry(p.url || p.offlineUrl);
  if (entry?.remoteUrl) p.remoteUrl = entry.remoteUrl;
}
for (const q of ho.pyqs || []) {
  const entry = findDriveEntry(q.offlinePdf);
  if (entry?.remoteUrl) q.remoteUrl = entry.remoteUrl;
}
for (const nc of ho.ncertExtracts || []) {
  const entry = findDriveEntry(nc.offlineUrl);
  if (entry?.remoteUrl) {
    nc.portalUrl = entry.remoteUrl;
    nc.remoteUrl = entry.remoteUrl;
  }
}
for (const ti of ho.topperInsights || []) {
  for (const c of ti.offlineCopies || []) {
    const entry = findDriveEntry(c.url);
    if (entry?.remoteUrl) c.remoteUrl = entry.remoteUrl;
  }
}
fs.writeFileSync(path.join(ROOT, 'src/data/history_optional.json'), JSON.stringify(ho, null, 2));
console.log('Bound history_optional.json papers, PYQs, NCERTs & topper copies to Google Drive URLs.');

// 3b. Update src/data/current_affairs.json (IE Digital+ magazines)
const ca = readJson(path.join(ROOT, 'src/data/current_affairs.json'));
let caBound = 0;
for (const m of ca.magazines || []) {
  const entry = findDriveEntry(m.offlineUrl);
  if (entry?.remoteUrl) {
    m.remoteUrl = entry.remoteUrl;
    caBound++;
  }
}
fs.writeFileSync(path.join(ROOT, 'src/data/current_affairs.json'), JSON.stringify(ca, null, 2));
console.log(`Bound current_affairs.json IE Digital+ magazines: ${caBound}/${(ca.magazines || []).length}`);

// 4. Update src/data/offline_library.json (+ newly fetched subject-wise topper PDFs)
const ol = readJson(path.join(ROOT, 'src/data/offline_library.json'));
const bulkToppersList = fs.existsSync('/tmp/bulk_topper_downloads.json')
  ? readJson('/tmp/bulk_topper_downloads.json')
  : [];
const existingUrls = new Set((ol.items || []).map((x) => x.url));
for (const bt of bulkToppersList) {
  if (!bt.offlineUrl || existingUrls.has(bt.offlineUrl)) continue;
  existingUrls.add(bt.offlineUrl);
  ol.items.push({
    category: 'toppers',
    filename: bt.filename,
    title: bt.title,
    paper: bt.paper,
    subject: bt.subject,
    sizeMB: bt.sizeMB || 0,
    url: bt.offlineUrl,
    remoteUrl: findDriveEntry(bt.offlineUrl)?.remoteUrl || bt.sourceDriveUrl || '',
  });
}
let olBound = 0;
for (const it of ol.items || []) {
  const entry = findDriveEntry(it.url);
  if (entry?.remoteUrl) {
    it.remoteUrl = entry.remoteUrl;
    olBound++;
  }
}
ol.totalFiles = ol.items.length;
// Also attach topper downloaded manifest remoteUrl entries if missing
const downloadedTopperManifest = fs.existsSync('/tmp/downloaded_topper_manifest.json')
  ? readJson('/tmp/downloaded_topper_manifest.json')
  : [];
for (const dtm of downloadedTopperManifest) {
  const hit = (ol.items || []).find((x) => x.url === dtm.offlineUrl);
  if (hit && dtm.remoteUrl && !hit.remoteUrl) {
    hit.remoteUrl = dtm.remoteUrl;
    olBound++;
  }
}
ol.cloudDriveFolderUrl = 'https://drive.google.com/drive/folders/1QaGfaqcACO7Q8Ewjq_hwkSA0NxHHiqJE';
fs.writeFileSync(path.join(ROOT, 'src/data/offline_library.json'), JSON.stringify(ol, null, 2));
console.log(`Bound offline_library.json items with remoteUrl: ${olBound}/${ol.items.length}`);

// 4b. Bind any local-only sarrthi.json classNotes + roadmap.json slots to Google Drive URLs
const sarrthiPath = path.join(ROOT, 'src/data/sarrthi.json');
const sarrthiJson = readJson(sarrthiPath);
let sarBound = 0;
for (const it of sarrthiJson.items || []) {
  for (const cn of it.classNotes || []) {
    const entry = findDriveEntry(cn.offlineUrl);
    if (entry?.remoteUrl && !/static\.pw\.live.*\.pdf/i.test(cn.portalUrl || '')) {
      cn.remoteUrl = entry.remoteUrl;
      cn.portalUrl = entry.remoteUrl;
      sarBound++;
    }
  }
}
if (sarBound > 0) {
  fs.writeFileSync(sarrthiPath, JSON.stringify(sarrthiJson, null, 2));
}
console.log(`Bound non-CDN sarrthi classNotes with Drive remoteUrl: ${sarBound}`);

// 4c. Enrich src/data/toppers.json with subjectWiseDownloads catalog
const toppersPath = path.join(ROOT, 'src/data/toppers.json');
const toppersJson = readJson(toppersPath);
const rankDir = path.join(ROOT, 'offline-library', 'toppers', 'rank-1-10-notes');
const rankEntries = fs.existsSync(rankDir)
  ? fs.readdirSync(rankDir).filter((f) => f.endsWith('.pdf')).map((f, idx) => {
      const offUrl = `/offline-library/toppers/rank-1-10-notes/${f}`;
      const drv = findDriveEntry(offUrl);
      const nice = f.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      let subject = 'General Studies (GS 1-4)';
      let paper = 'GS Mains';
      if (/polity|governance/i.test(f)) { subject = 'Polity, Governance & IR (GS 2)'; paper = 'GS 2'; }
      else if (/economy|infrastructure|industry|employment/i.test(f)) { subject = 'Economy & GS 3'; paper = 'GS 3'; }
      else if (/geography/i.test(f)) { subject = 'Geography (GS 1)'; paper = 'GS 1'; }
      else if (/environment/i.test(f)) { subject = 'Environment (GS 3)'; paper = 'GS 3'; }
      else if (/ethics/i.test(f)) { subject = 'Ethics & Case Studies (GS 4)'; paper = 'GS 4'; }
      else if (/essay/i.test(f)) { subject = 'Essay'; paper = 'Essay'; }
      else if (/architecture/i.test(f)) { subject = 'History & Art Culture (GS 1)'; paper = 'GS 1'; }
      else if (/innovation/i.test(f)) { subject = 'Science & Tech (GS 3)'; paper = 'GS 3'; }
      return {
        id: `RANK1-10-${idx + 1}`,
        title: nice,
        topper: nice.split(' ').slice(0, 2).join(' '),
        rank: 'Rank 1–10',
        year: 2024,
        subject,
        paper,
        kind: /copy/i.test(f) ? 'Evaluated Answer Copy' : 'Topper Subject Notes',
        offlineUrl: offUrl,
        remoteUrl: drv?.remoteUrl || '',
        sizeMB: Number((fs.statSync(path.join(rankDir, f)).size / 1048576).toFixed(2)),
        pages: 0,
        excerpt: `Rank 1–10 curated topper booklet (${nice}) synced to UPSC Chakra Cloud Drive.`,
      };
    })
  : [];

const combinedTopperVault = [
  ...bulkToppersList.map((bt, idx) => {
    const drv = findDriveEntry(bt.offlineUrl);
    return {
      id: `SW-TOP-${idx + 1}`,
      title: bt.title,
      topper: bt.topper,
      rank: bt.rank,
      year: bt.year,
      subject: bt.subject,
      paper: bt.paper,
      kind: bt.kind,
      offlineUrl: bt.offlineUrl,
      remoteUrl: drv?.remoteUrl || bt.sourceDriveUrl || '',
      sizeMB: bt.sizeMB || 0,
      pages: bt.pages || 0,
      excerpt: bt.excerpt || '',
    };
  }),
  ...rankEntries,
];

toppersJson.subjectWiseDownloads = combinedTopperVault;
fs.writeFileSync(toppersPath, JSON.stringify(toppersJson, null, 2));
console.log(`Updated toppers.json subjectWiseDownloads catalog: ${combinedTopperVault.length} booklets.`);

// 5. Register Drive URLs in SQLite offline_artifacts & sync_logs
const sql = ['BEGIN TRANSACTION;'];
for (const [k, info] of Object.entries(byKey)) {
  if (!k.startsWith('/offline-library/') || !info?.remoteUrl) continue;
  sql.push(`UPDATE offline_artifacts SET source = ${sqlEsc(info.remoteUrl)} WHERE url = ${sqlEsc(k)};`);
}
sql.push(
  `INSERT INTO sync_logs (job_type, status, records_processed, details, ran_at) VALUES ('gdrive_cloud_bind', 'ok', ${Object.keys(byKey).length}, ${sqlEsc(`Bound ${refChaptersBound} split chapters + ${fullBooksBound} full books + ${olBound} vault PDFs to Google Drive folder 1QaGfaqcACO7Q8Ewjq_hwkSA0NxHHiqJE`)}, ${sqlEsc(new Date().toISOString())});`
);
sql.push('COMMIT;');
fs.writeFileSync('/tmp/gdrive_bind.sql', sql.join('\n'));
execSync(`sqlite3 "${DB_PATH}" < /tmp/gdrive_bind.sql`, { stdio: 'inherit' });
console.log('Updated SQLite offline_artifacts with Google Drive URLs.');
