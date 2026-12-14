#!/usr/bin/env node
/**
 * Uploads all locally-hosted UPSC Chakra standard books, 541 split chapters,
 * NCERTs, IE Digital+ magazines, History Optional papers, UPSC GS papers,
 * and Topper booklets to the user's integrated Google Drive under
 * "UPSC Chakra Cloud Library" (`1QaGfaqcACO7Q8Ewjq_hwkSA0NxHHiqJE`).
 */
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);
const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const DOWNLOADS = '/Users/adityasourav/Downloads';
const DRIVE_ROOT_ID = '1QaGfaqcACO7Q8Ewjq_hwkSA0NxHHiqJE';
const MANIFEST_PATH = '/tmp/gdrive_upload_manifest.json';

const readJson = (p, fb = null) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fb);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let manifest = readJson(MANIFEST_PATH, {
  folders: {}, // folderKey -> driveId
  files: {
    // Already uploaded test file
    '/offline-library/reference/laxmikanth-8e/ch-05-preamble-of-the-constitution.pdf': {
      driveId: '1ciBtUWkcYkO8dc8mXQD4AJkVKAHmlOe6',
      remoteUrl: 'https://drive.google.com/file/d/1ciBtUWkcYkO8dc8mXQD4AJkVKAHmlOe6/view',
      previewUrl: 'https://drive.google.com/file/d/1ciBtUWkcYkO8dc8mXQD4AJkVKAHmlOe6/preview',
      filename: 'ch-05-preamble-of-the-constitution.pdf',
    },
  },
});

function saveManifest() {
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
}

async function runGdriveWithRetry(args, retries = 5, timeoutMs = 240000) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const { stdout, stderr } = await execFileAsync('gdrive', args, { maxBuffer: 8 * 1024 * 1024, timeout: timeoutMs });
      return `${stdout}\n${stderr}`.trim();
    } catch (err) {
      const msg = `${err.stdout || ''}\n${err.stderr || ''}\n${err.message || ''}`;
      if (attempt < retries && /rateLimitExceeded|403|429|500|502|503|quota|timeout|ECONNRESET|ETIMEDOUT/i.test(msg)) {
        const waitMs = Math.min(12000, 800 * Math.pow(2, attempt) + Math.floor(Math.random() * 500));
        await sleep(waitMs);
        continue;
      }
      throw new Error(`gdrive ${args.join(' ')} failed: ${msg}`);
    }
  }
}

async function ensureFolder(folderKey, name, parentId = DRIVE_ROOT_ID) {
  if (manifest.folders[folderKey]) return manifest.folders[folderKey];
  const out = await runGdriveWithRetry(['mutate', 'mkdir', name, '--parent', parentId]);
  const m = out.match(/\(ID:\s*([A-Za-z0-9_-]+)\)/);
  if (!m) throw new Error(`Could not parse folder ID from: ${out}`);
  manifest.folders[folderKey] = m[1];
  saveManifest();
  return m[1];
}

async function uploadOne(item) {
  let rec = manifest.files[item.key];
  if (!rec?.driveId) {
    if (!fs.existsSync(item.localPath)) return 'missing';
    const sz = fs.statSync(item.localPath).size;
    if (sz > 115 * 1024 * 1024) return 'skipped_large';
    const out = await runGdriveWithRetry(['mutate', 'upload', item.localPath, '--parent', item.parentId]);
    const m = out.match(/\(ID:\s*([A-Za-z0-9_-]+)\)/);
    if (!m) throw new Error(`Could not parse file ID for ${item.localPath}: ${out}`);
    const driveId = m[1];
    rec = {
      driveId,
      remoteUrl: `https://drive.google.com/file/d/${driveId}/view`,
      previewUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      filename: path.basename(item.localPath),
      bookId: item.bookId || null,
      category: item.category || null,
    };
    manifest.files[item.key] = rec;
    for (const ek of item.extraKeys || []) {
      manifest.files[ek] = { ...rec };
    }
    return 'uploaded';
  }
  for (const ek of item.extraKeys || []) {
    if (!manifest.files[ek]) manifest.files[ek] = { ...rec };
  }
  return 'cached';
}

async function main() {
  const refBooks = readJson(path.join(ROOT, 'src/data/reference_books.json'));
  const offLib = readJson(path.join(ROOT, 'src/data/offline_library.json'));

  console.log('Ensuring root subfolders in Google Drive...');
  const fRefRoot = await ensureFolder('ref-root', '01-Reference-Chapters');
  const fFullBooks = await ensureFolder('full-books', '02-Full-Standard-Books');
  const fIePlus = await ensureFolder('ie-plus', '03-IE-Digital-Plus');
  const fHistPapers = await ensureFolder('hist-papers', '04-History-Optional-Papers');
  const fNcert = await ensureFolder('ncert-core', '05-NCERT-Core');
  const fToppers = await ensureFolder('toppers-mgp', '06-Topper-MGP-Booklets');
  const fUpscPapers = await ensureFolder('upsc-papers', '07-UPSC-GS-Papers');
  const fSubjectToppers = await ensureFolder('subject-toppers', '08-Rank-1-50-Subject-Toppers');
  const fSarrthiMissing = await ensureFolder('sarrthi-missing', '09-Sarrthi-Missing-Notes');

  // Pre-create 55 reference book subfolders sequentially cleanly
  const refSubFolders = {};
  const uniqueBooks = new Map();
  for (const b of refBooks.books || []) {
    uniqueBooks.set(b.bookId, b);
    refSubFolders[b.bookId] = await ensureFolder(`ref::${b.bookId}`, `${b.bookId}`, fRefRoot);
  }

  const queue = [];

  // 1. All 541 Split Reference Chapters (Highest priority!)
  for (const ch of refBooks.chapters || []) {
    const localPath = path.join(ROOT, ch.offlineUrl.replace(/^\//, ''));
    queue.push({
      key: ch.offlineUrl,
      localPath,
      parentId: refSubFolders[ch.bookId] || fRefRoot,
      bookId: ch.bookId,
      category: 'reference-chapter',
    });
  }

  // 2. Deduplicated Full Standard Books from ~/Downloads (avoid uploading shared compiled NCERT omnibus PDFs multiple times!)
  const fullByPath = new Map();
  for (const b of uniqueBooks.values()) {
    const cand = path.join(DOWNLOADS, b.filename);
    if (!fs.existsSync(cand)) continue;
    const key = `fullbook::${b.bookId}`;
    if (fullByPath.has(cand)) {
      fullByPath.get(cand).extraKeys.push(key);
    } else {
      const entry = {
        key,
        extraKeys: [],
        localPath: cand,
        parentId: fFullBooks,
        bookId: b.bookId,
        category: 'full-standard-book',
      };
      fullByPath.set(cand, entry);
      queue.push(entry);
    }
  }

  // 3. IE Digital Plus, History Optional Papers & Topper Notes, NCERTs, All Topper Booklets, UPSC GS Papers
  const seenKeys = new Set(queue.map((q) => q.key));
  for (const it of offLib.items || []) {
    if (it.category === 'reference' || it.category === 'sarrthi') continue;
    let parentId = fUpscPapers;
    if (it.category === 'ie-digital-plus') parentId = fIePlus;
    else if (it.category === 'history-optional') parentId = fHistPapers;
    else if (it.category === 'ncert') parentId = fNcert;
    else if (it.category === 'toppers') {
      parentId = it.url.includes('/subject-wise/') || it.url.includes('/rank-1-10-notes/') ? fSubjectToppers : fToppers;
    }

    if (!seenKeys.has(it.url)) {
      seenKeys.add(it.url);
      queue.push({
        key: it.url,
        localPath: path.join(ROOT, it.url.replace(/^\//, '')),
        parentId,
        category: it.category,
      });
    }
  }

  // 4. Bulk Subject-Wise Topper PDFs + History Opt Topper PDFs (<115MB) + Any Sarrthi classNotes lacking remote CDN
  const bulkToppersDir = path.join(ROOT, 'offline-library', 'toppers', 'subject-wise');
  if (fs.existsSync(bulkToppersDir)) {
    for (const f of fs.readdirSync(bulkToppersDir).filter((x) => x.endsWith('.pdf'))) {
      const k = `/offline-library/toppers/subject-wise/${f}`;
      if (!seenKeys.has(k)) {
        seenKeys.add(k);
        queue.push({ key: k, localPath: path.join(bulkToppersDir, f), parentId: fSubjectToppers, category: 'toppers' });
      }
    }
  }
  const rankNotesDir = path.join(ROOT, 'offline-library', 'toppers', 'rank-1-10-notes');
  if (fs.existsSync(rankNotesDir)) {
    for (const f of fs.readdirSync(rankNotesDir).filter((x) => x.endsWith('.pdf'))) {
      const k = `/offline-library/toppers/rank-1-10-notes/${f}`;
      if (!seenKeys.has(k)) {
        seenKeys.add(k);
        queue.push({ key: k, localPath: path.join(rankNotesDir, f), parentId: fSubjectToppers, category: 'toppers' });
      }
    }
  }
  const histTopDir = path.join(ROOT, 'offline-library', 'history-optional', 'topper-notes');
  if (fs.existsSync(histTopDir)) {
    for (const f of fs.readdirSync(histTopDir).filter((x) => x.endsWith('.pdf'))) {
      const k = `/offline-library/history-optional/topper-notes/${f}`;
      if (!seenKeys.has(k)) {
        seenKeys.add(k);
        queue.push({ key: k, localPath: path.join(histTopDir, f), parentId: fHistPapers, category: 'history-optional' });
      }
    }
  }
  const sarrthiData = readJson(path.join(ROOT, 'src/data/sarrthi.json'), { items: [] });
  for (const it of sarrthiData.items || []) {
    for (const cn of it.classNotes || []) {
      if (!/static\.pw\.live.*\.pdf/i.test(cn.portalUrl || '') && !cn.remoteUrl && cn.offlineUrl && !seenKeys.has(cn.offlineUrl)) {
        seenKeys.add(cn.offlineUrl);
        queue.push({
          key: cn.offlineUrl,
          localPath: path.join(ROOT, cn.offlineUrl.replace(/^\//, '')),
          parentId: fSarrthiMissing,
          category: 'sarrthi',
        });
      }
    }
  }

  console.log(`Queued ${queue.length} files for Google Drive upload (already cached=${Object.keys(manifest.files).length}).`);

  let idx = 0;
  let uploaded = 0;
  let cached = 0;
  let skipped = 0;
  let failed = 0;
  const CONCURRENCY = 6;

  async function worker() {
    while (true) {
      const cur = idx++;
      if (cur >= queue.length) break;
      const item = queue[cur];
      try {
        const res = await uploadOne(item);
        if (res === 'uploaded') uploaded++;
        else if (res === 'cached') cached++;
        else skipped++;
        if ((uploaded + cached + skipped) % 15 === 0) {
          saveManifest();
          console.log(`Drive upload progress: ${uploaded + cached + skipped + failed}/${queue.length} (new=${uploaded}, cached=${cached}, skipped=${skipped}, failed=${failed})`);
        }
      } catch (e) {
        failed++;
        console.error(`Failed ${item.key}: ${e.message.slice(0, 140)}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  saveManifest();
  console.log(`COMPLETED Google Drive upload! Total=${queue.length}, uploaded=${uploaded}, cached=${cached}, skipped=${skipped}, failed=${failed}`);
}

main().catch((e) => {
  saveManifest();
  console.error(e);
  process.exit(1);
});
