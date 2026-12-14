#!/usr/bin/env node
/**
 * Fetches Subject-Wise Topper Notes & Evaluated Answer Copies in bulk
 * from upscpdf.com (WP REST API) + Google Drive public shared folders/files,
 * verifies %PDF- headers, extracts page count & key opening insights via PDFKit,
 * and saves them under offline-library/toppers/subject-wise/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const OUT_DIR = path.join(ROOT, 'offline-library', 'toppers', 'subject-wise');
const OUT_MANIFEST = '/tmp/bulk_topper_downloads.json';

fs.mkdirSync(OUT_DIR, { recursive: true });

function cleanHtmlText(s = '') {
  return String(s)
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(s = '') {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
}

function inferSubjectAndType(text = '') {
  const low = text.toLowerCase();
  let subject = 'General Studies (GS 1-4)';
  let paper = 'GS Mains';
  if (/ethics|gs[- ]?4|integrity|aptitude/i.test(low)) {
    subject = 'Ethics & Case Studies (GS 4)';
    paper = 'GS 4';
  } else if (/essay/i.test(low)) {
    subject = 'Essay';
    paper = 'Essay';
  } else if (/history optional/i.test(low)) {
    subject = 'History Optional';
    paper = 'History Opt';
  } else if (/polity|governance|gs[- ]?2|ir\b|international relations|constitution/i.test(low)) {
    subject = 'Polity, Governance & IR (GS 2)';
    paper = 'GS 2';
  } else if (/economy|economic|budget|gs[- ]?3|science|tech|internal security|environment|disaster|agri/i.test(low)) {
    subject = /science|tech/i.test(low)
      ? 'Science & Tech (GS 3)'
      : /environment/i.test(low)
      ? 'Environment (GS 3)'
      : /security/i.test(low)
      ? 'Internal Security (GS 3)'
      : 'Economy & GS 3';
    paper = 'GS 3';
  } else if (/geography|society|history|art|culture|gs[- ]?1/i.test(low)) {
    subject = /geography/i.test(low)
      ? 'Geography (GS 1)'
      : /society/i.test(low)
      ? 'Indian Society (GS 1)'
      : 'History & Art Culture (GS 1)';
    paper = 'GS 1';
  }

  const kind = /answer cop|evaluated|test\s*\d+|awfg|mgp|ats/i.test(low)
    ? 'Evaluated Answer Copy'
    : 'Topper Subject Notes';
  return { subject, paper, kind };
}

function extractTopperMeta(title = '') {
  const rankMatch = title.match(/\bAIR[- ]?(\d{1,3})\b|\bRank[- ]?(\d{1,3})\b/i);
  const rank = rankMatch ? `AIR ${rankMatch[1] || rankMatch[2]}` : 'Top Ranker';
  const yearMatch = title.match(/\b(202[0-6])\b/);
  const year = yearMatch ? Number(yearMatch[1]) : 2025;
  const namePart = title.split('(')[0].replace(/UPSC.*|PDF Download|Topper.*|Notes.*/gi, '').trim();
  return { topper: namePart || 'UPSC Topper', rank, year };
}

async function expandDriveFolder(folderId) {
  try {
    const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${folderId}#list`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(9000),
    });
    if (!r.ok) return [];
    const html = await r.text();
    const titles = [...html.matchAll(/class="flip-entry-title"[^>]*>([^<]+)</g)].map((m) => cleanHtmlText(m[1]));
    const ids = [...new Set([...html.matchAll(/\/file\/d\/([A-Za-z0-9_-]{20,})/g)].map((m) => m[1]))];
    const items = [];
    for (let i = 0; i < ids.length; i++) {
      items.push({ fileId: ids[i], entryName: titles[i] || `document-${i + 1}.pdf` });
    }
    return items;
  } catch {
    return [];
  }
}

async function downloadDrivePdf(fileId, destPath, maxBytes = 48 * 1024 * 1024) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 20000) {
    return fs.statSync(destPath).size;
  }
  const url = `https://drive.google.com/uc?export=download&id=${fileId}`;
  try {
    let res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      redirect: 'follow',
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) return 0;
    let ct = res.headers.get('content-type') || '';
    let buf = Buffer.from(await res.arrayBuffer());

    // Handle Google Drive virus scan confirmation interstitial if HTML returned
    if (ct.includes('text/html') && !buf.subarray(0, 5).toString().startsWith('%PDF')) {
      const html = buf.toString('utf8');
      const confirmMatch = html.match(/confirm=([0-9A-Za-z_-]+)/) || html.match(/name="confirm"\s+value="([^"]+)"/);
      const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/);
      if (confirmMatch || /download-form/i.test(html)) {
        const confirmVal = confirmMatch ? confirmMatch[1] : 't';
        const uuidPart = uuidMatch ? `&uuid=${uuidMatch[1]}` : '';
        const url2 = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=${confirmVal}${uuidPart}`;
        res = await fetch(url2, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          redirect: 'follow',
          signal: AbortSignal.timeout(30000),
        });
        if (!res.ok) return 0;
        buf = Buffer.from(await res.arrayBuffer());
      }
    }

    if (buf.length < 15000 || buf.length > maxBytes) return 0;
    if (!buf.subarray(0, 5).toString('utf8').startsWith('%PDF-')) return 0;
    fs.writeFileSync(destPath, buf);
    return buf.length;
  } catch {
    return 0;
  }
}

async function extractPdfMetaSwift(pdfPaths) {
  if (!pdfPaths.length) return {};
  const listFile = '/tmp/topper_pdf_list.json';
  const outFile = '/tmp/topper_pdf_meta.json';
  fs.writeFileSync(listFile, JSON.stringify(pdfPaths));
  const swiftSrc = `
import Foundation
import PDFKit

let args = CommandLine.arguments
let listData = try Data(contentsOf: URL(fileURLWithPath: "${listFile}"))
let paths = try JSONDecoder().decode([String].self, from: listData)
var result: [String: [String: Any]] = [:]

for p in paths {
    let url = URL(fileURLWithPath: p)
    if let doc = PDFDocument(url: url) {
        var text = ""
        let limit = min(doc.pageCount, 3)
        for i in 0..<limit {
            if let page = doc.page(at: i), let s = page.string {
                text += " " + s
            }
        }
        let cleaned = text.replacingOccurrences(of: "\\\\s+", with: " ", options: .regularExpression).trimmingCharacters(in: .whitespacesAndNewlines)
        result[p] = [
            "pages": doc.pageCount,
            "excerpt": String(cleaned.prefix(700))
        ]
    }
}
let outData = try JSONSerialization.data(withJSONObject: result, options: [])
try outData.write(to: URL(fileURLWithPath: "${outFile}"))
`;
  fs.writeFileSync('/tmp/extract_topper_meta.swift', swiftSrc);
  try {
    await execFileAsync('swift', ['/tmp/extract_topper_meta.swift'], { timeout: 60000 });
    return JSON.parse(fs.readFileSync(outFile, 'utf8'));
  } catch {
    return {};
  }
}

async function main() {
  const candidates = [];
  const seenFileId = new Set();

  // Exclude unrelated state/optional subjects so we focus 100% on GS 1-4, Essay, Polity, Economy, Geo, Env, S&T, History Opt
  const skipRegex = /\b(sociology|psir|anthropology|mathematics|commerce|botany|zoology|law optional|medical|electrical|mechanical|civil engineering|hindi literature|tamil|marathi|punjabi|gujarati|philosophy)\b/i;

  const queries = [
    'https://upscpdf.com/wp-json/wp/v2/posts?per_page=80&page=1&search=topper',
    'https://upscpdf.com/wp-json/wp/v2/posts?per_page=80&page=2&search=topper',
    'https://upscpdf.com/wp-json/wp/v2/posts?per_page=60&page=1&search=answer%20copy',
  ];

  const posts = [];
  const seenPostId = new Set();
  for (const url of queries) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(10000) });
      if (!r.ok) continue;
      const arr = await r.json();
      for (const p of arr) {
        if (!p?.id || seenPostId.has(p.id)) continue;
        seenPostId.add(p.id);
        posts.push(p);
      }
    } catch {
      // skip
    }
  }

  console.log(`Fetched ${posts.length} unique topper posts from upscpdf.com`);

  for (const p of posts) {
    const rawTitle = cleanHtmlText(p.title?.rendered || '');
    if (!rawTitle || skipRegex.test(rawTitle)) continue;
    const html = p.content?.rendered || '';
    const fileIds = [...new Set([...html.matchAll(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{20,})/g)].map((m) => m[1]))];
    const folderIds = [...new Set([...html.matchAll(/drive\.google\.com\/drive\/folders\/([A-Za-z0-9_-]{20,})/g)].map((m) => m[1]))];
    const topperMeta = extractTopperMeta(rawTitle);

    for (const fid of fileIds.slice(0, 4)) {
      if (seenFileId.has(fid)) continue;
      seenFileId.add(fid);
      const cls = inferSubjectAndType(rawTitle);
      candidates.push({
        fileId: fid,
        title: rawTitle.replace(/\s*PDF Download$/i, ''),
        sourcePost: p.link,
        sourceDriveUrl: `https://drive.google.com/file/d/${fid}/view`,
        ...topperMeta,
        ...cls,
      });
    }

    // Expand up to 2 folders per post (capped 3 files per folder to cover many toppers & subjects)
    for (const fld of folderIds.slice(0, 1)) {
      const folderEntries = await expandDriveFolder(fld);
      let addedFromFolder = 0;
      for (const fe of folderEntries) {
        if (seenFileId.has(fe.fileId)) continue;
        if (skipRegex.test(fe.entryName)) continue;
        if (!/\.pdf$/i.test(fe.entryName) && !/test|gs|essay|ethics|polity|econ|hist|geo|env|sci/i.test(fe.entryName)) continue;
        seenFileId.add(fe.fileId);
        const combinedTitle = `${topperMeta.topper} (${topperMeta.rank}) – ${fe.entryName.replace(/\.pdf$/i, '')}`;
        const cls = inferSubjectAndType(`${rawTitle} ${fe.entryName}`);
        candidates.push({
          fileId: fe.fileId,
          title: combinedTitle,
          sourcePost: p.link,
          sourceDriveUrl: `https://drive.google.com/file/d/${fe.fileId}/view`,
          ...topperMeta,
          ...cls,
        });
        addedFromFolder++;
        if (addedFromFolder >= 3) break;
      }
    }
  }

  console.log(`Discovered ${candidates.length} relevant GS/Essay/History topper PDF candidates. Downloading top 45...`);

  const targetList = candidates.slice(0, 45);
  const downloaded = [];
  let idx = 0;

  async function dlWorker() {
    while (true) {
      const i = idx++;
      if (i >= targetList.length) break;
      const item = targetList[i];
      const fname = `${slugify(item.title)}-${item.fileId.slice(0, 6)}.pdf`;
      const destPath = path.join(OUT_DIR, fname);
      const sizeBytes = await downloadDrivePdf(item.fileId, destPath);
      if (sizeBytes > 0) {
        downloaded.push({
          ...item,
          filename: fname,
          localPath: destPath,
          offlineUrl: `/offline-library/toppers/subject-wise/${fname}`,
          sizeMB: Number((sizeBytes / 1048576).toFixed(2)),
        });
      }
    }
  }

  await Promise.all(Array.from({ length: 6 }, () => dlWorker()));
  console.log(`Downloaded ${downloaded.length} valid PDFs to ${OUT_DIR}. Extracting PDFKit insights...`);

  const metaMap = await extractPdfMetaSwift(downloaded.map((d) => d.localPath));
  for (const d of downloaded) {
    const meta = metaMap[d.localPath] || {};
    d.pages = meta.pages || 0;
    d.excerpt = meta.excerpt || `${d.kind} by ${d.topper} (${d.rank}) for ${d.subject}.`;
  }

  fs.writeFileSync(OUT_MANIFEST, JSON.stringify(downloaded, null, 2));
  console.log(`Saved ${downloaded.length} bulk subject-wise topper records to ${OUT_MANIFEST}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
