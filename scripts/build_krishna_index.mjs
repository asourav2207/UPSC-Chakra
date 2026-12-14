#!/usr/bin/env node
/**
 * Builds:
 *   1. SQLite FTS5 virtual table `knowledge_fts` inside db/upsc_chakra.db
 *   2. Compressed BM25 + sentence-ready index `src/data/krishna_index.json.gz` for Netlify
 * Indexes:
 *   - 541 split Reference Book Chapters (`reference_books.json` + `knowledge_texts.json.gz`)
 *   - 474+ Vision-OCR Sarrthi Handouts (`sarrthi.json` + `knowledge_texts.json.gz`)
 *   - 42 Syllabus 360° Topic Discussions (`topic_discussions.json`)
 *   - History Optional Topper Notes & 90 SelfStudyHistory Briefs (`history_optional.json`)
 *   - Topper Subject-Wise Notes & MGP Answer Copies (`toppers.json`)
 *   - Daily Newspaper & PIB Updates (`current_affairs.json`)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { KRISHNA_STOPWORDS } from '../netlify/functions/krishna-engine.mjs';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const DATA_DIR = path.join(ROOT, 'src', 'data');
const DB_PATH = path.join(ROOT, 'db', 'upsc_chakra.db');
const OUT_GZ = path.join(DATA_DIR, 'krishna_index.json.gz');

const readJson = (p, fb = {}) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fb);
const cleanText = (s = '') => String(s || '').replace(/\u0000/g, ' ').replace(/\s+/g, ' ').trim();
const sqlEsc = (v = '') => `'${String(v).replace(/'/g, "''")}'`;

function main() {
  const refBooks = readJson(path.join(DATA_DIR, 'reference_books.json'), { chapters: [] });
  const ktPath = path.join(DATA_DIR, 'knowledge_texts.json.gz');
  const kt = fs.existsSync(ktPath)
    ? JSON.parse(zlib.gunzipSync(fs.readFileSync(ktPath)).toString('utf8'))
    : { refTexts: {}, sarTexts: {} };
  const sarrthi = readJson(path.join(DATA_DIR, 'sarrthi.json'), { items: [] });
  const td = readJson(path.join(DATA_DIR, 'topic_discussions.json'), { topics: [] });
  const ho = readJson(path.join(DATA_DIR, 'history_optional.json'), {});
  const toppers = readJson(path.join(DATA_DIR, 'toppers.json'), {});
  const ca = readJson(path.join(DATA_DIR, 'current_affairs.json'), {});

  // Build quick lookup from Sarrthi items to classNote urls
  const sarNoteUrlMap = new Map();
  for (const it of sarrthi.items || []) {
    for (const cn of it.classNotes || []) {
      if (cn.id) sarNoteUrlMap.set(cn.id, cn);
    }
  }

  const docs = [];

  // 1. 541 Split Reference Book Chapters
  for (const ch of refBooks.chapters || []) {
    const rawTxt = kt.refTexts?.[ch.id] || ch.excerpt || ch.coreSummary || '';
    const body = cleanText(`${ch.coreSummary || ''} ${(ch.prelimsFacts || []).join('. ')} ${(ch.mainsApplications || []).join('. ')} ${rawTxt}`).slice(0, 7200);
    docs.push({
      id: ch.id,
      kind: `Ref Book · ${ch.bookCategory || ch.subject || 'GS'}`,
      title: `${(ch.bookTitle || '').split('—')[0].trim()} · Ch.${ch.chNum}: ${ch.title}`,
      subtitle: cleanText(ch.coreSummary || ''),
      keywords: cleanText([...(ch.keyConcepts || []), ch.subject, ch.paper, ch.bookTitle].join(' ')),
      body,
      len: body.split(/\s+/).length,
      offlineUrl: ch.offlineUrl || '',
      portalUrl: ch.portalUrl || ch.remoteUrl || '',
    });
  }

  // 2. 474 Vision-OCR Sarrthi Class Notes / Handouts
  const sarEntries = Object.values(kt.sarTexts || {});
  for (const sr of sarEntries) {
    const linked = sarNoteUrlMap.get(sr.id) || {};
    const body = cleanText(`${sr.coreSummary || ''} ${sr.fullText || ''}`).slice(0, 5200);
    docs.push({
      id: sr.id || `SAR-${docs.length}`,
      kind: `Sarrthi Handout · ${sr.subject || 'GS'}`,
      title: sr.title || linked.title || 'Sarrthi Class Handout',
      subtitle: cleanText(sr.coreSummary || linked.coreSummary || ''),
      keywords: cleanText(`${sr.subject || ''} ${sr.unit || ''} ${linked.kind || ''}`),
      body,
      len: body.split(/\s+/).length,
      offlineUrl: sr.offlineUrl || linked.offlineUrl || '',
      portalUrl: sr.portalUrl || linked.portalUrl || '',
    });
  }

  // 3. 42 Syllabus 360 Topic Discussions
  for (const t of td.topics || []) {
    const body = cleanText(`${t.synthesizedBrief || ''} ${t.studyDirective || ''} ${(t.subPoints || []).join('. ')}`).slice(0, 4000);
    docs.push({
      id: t.id,
      kind: `360° Syllabus Topic · ${t.paper || 'GS'}`,
      title: `${t.id}: ${t.title}`,
      subtitle: cleanText(t.synthesizedBrief || ''),
      keywords: cleanText(`${t.subject || ''} ${t.paper || ''} ${(t.subPoints || []).join(' ')}`),
      body,
      len: body.split(/\s+/).length,
      offlineUrl: '',
      portalUrl: '',
    });
  }

  // 4. History Optional: SelfStudyHistory + Downloaded Topper Notebooks
  for (const s of ho.selfStudyTopics || []) {
    const body = cleanText(`${s.summary || ''} ${(s.keyPointers || []).join('. ')}`).slice(0, 3600);
    docs.push({
      id: `SSH-${docs.length}`,
      kind: `History Optional · SelfStudyHistory`,
      title: `${s.title} (${s.period || 'History Optional'})`,
      subtitle: cleanText(s.summary || ''),
      keywords: cleanText(`history optional selfstudyhistory ${s.period || ''} ${s.title || ''}`),
      body,
      len: body.split(/\s+/).length,
      offlineUrl: '',
      portalUrl: s.url || '',
    });
  }
  for (const tn of ho.downloadedTopperNotes || []) {
    const body = cleanText(`${tn.coreSummary || ''} ${(tn.valueAddPointers || []).join('. ')}`).slice(0, 3500);
    docs.push({
      id: tn.id || `HO-TOP-${docs.length}`,
      kind: `History Opt Topper (${tn.topper})`,
      title: `${tn.topper}: ${tn.title}`,
      subtitle: cleanText(tn.coreSummary || ''),
      keywords: cleanText(`history optional ${tn.topper} ${tn.period || ''} ${tn.title || ''}`),
      body,
      len: body.split(/\s+/).length,
      offlineUrl: tn.offlineUrl || '',
      portalUrl: tn.remoteUrl || '',
    });
  }

  // 5. Rank 1-50 Subject-Wise Topper Notes & Answer Copies
  for (const sw of toppers.subjectWiseDownloads || []) {
    const body = cleanText(`${sw.excerpt || ''} ${(sw.keyTakeaways || []).join('. ')}`).slice(0, 3200);
    docs.push({
      id: sw.id || `TOP-SW-${docs.length}`,
      kind: `${sw.kind || 'Topper Notes'} · ${sw.subject}`,
      title: sw.title,
      subtitle: cleanText(sw.excerpt || ''),
      keywords: cleanText(`${sw.topper || ''} ${sw.rank || ''} ${sw.subject || ''} ${sw.paper || ''} topper answer copy notes`),
      body,
      len: body.split(/\s+/).length,
      offlineUrl: sw.offlineUrl || '',
      portalUrl: sw.remoteUrl || sw.sourceDriveUrl || '',
    });
  }

  // 6. Live Indian Express Newspaper & PIB/Budget Updates
  for (const art of ca.newspaperDigest?.analyzedArticles || []) {
    const body = cleanText(`${art.summary || ''} ${(art.prelimsFacts || []).join('. ')} ${art.mainsTakeaway || ''} ${(art.rawText || '').slice(0, 2200)}`);
    docs.push({
      id: art.id,
      kind: `Daily Newspaper · ${art.section}`,
      title: art.title,
      subtitle: cleanText((art.prelimsFacts || [])[0] || art.summary || ''),
      keywords: cleanText(`${art.subject} ${art.paper} ${art.microTopicTitle} indian express newspaper current affairs`),
      body,
      len: body.split(/\s+/).length,
      offlineUrl: '',
      portalUrl: art.url || '',
    });
  }
  for (const pb of ca.pibAndBudgetUpdates || []) {
    const body = cleanText(`${(pb.metricsOrFacts || []).join('. ')} ${pb.mainsTakeaway || ''} ${(pb.rawText || '').slice(0, 1800)}`);
    docs.push({
      id: pb.id,
      kind: `PIB / Budget · ${pb.ministry}`,
      title: pb.headline,
      subtitle: cleanText((pb.metricsOrFacts || [])[0] || pb.mainsTakeaway || ''),
      keywords: cleanText(`${pb.subject} ${pb.paper} ${pb.ministry} ${pb.category} pib budget government`),
      body,
      len: body.split(/\s+/).length,
      offlineUrl: '',
      portalUrl: pb.url || '',
    });
  }

  // Compute global document frequency (DF) & IDF across indexed docs
  const df = new Map();
  let totalLen = 0;
  for (const d of docs) {
    totalLen += d.len;
    const seen = new Set(
      cleanText(`${d.title} ${d.keywords} ${d.body}`)
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !KRISHNA_STOPWORDS.has(w))
    );
    for (const w of seen) {
      df.set(w, (df.get(w) || 0) + 1);
    }
  }

  const N = docs.length || 1;
  const idf = {};
  for (const [term, count] of df.entries()) {
    if (count >= 1) {
      idf[term] = Number(Math.log(1 + (N - count + 0.5) / (count + 0.5)).toFixed(3));
    }
  }

  const indexPayload = {
    builtAt: new Date().toISOString(),
    totalDocs: docs.length,
    avgLen: Math.round(totalLen / N),
    idf,
    docs,
  };

  fs.writeFileSync(OUT_GZ, zlib.gzipSync(JSON.stringify(indexPayload)));
  console.log(
    `Built compressed Krishna BM25 Index: ${OUT_GZ} (${(fs.statSync(OUT_GZ).size / 1048576).toFixed(2)} MB, ${docs.length} docs, ${Object.keys(idf).length} terms)`
  );

  // Build SQLite FTS5 virtual table inside db/upsc_chakra.db
  if (fs.existsSync(DB_PATH)) {
    const sqlLines = [
      'PRAGMA journal_mode=WAL;',
      'DROP TABLE IF EXISTS knowledge_fts;',
      "CREATE VIRTUAL TABLE knowledge_fts USING fts5(doc_id UNINDEXED, kind UNINDEXED, title, subtitle, keywords, body, offline_url UNINDEXED, portal_url UNINDEXED, tokenize='porter unicode61');",
      'BEGIN TRANSACTION;',
    ];
    for (const d of docs) {
      sqlLines.push(
        `INSERT INTO knowledge_fts (doc_id, kind, title, subtitle, keywords, body, offline_url, portal_url) VALUES (${[
          sqlEsc(d.id),
          sqlEsc(d.kind),
          sqlEsc(d.title),
          sqlEsc(d.subtitle),
          sqlEsc(d.keywords),
          sqlEsc(d.body),
          sqlEsc(d.offlineUrl),
          sqlEsc(d.portalUrl),
        ].join(', ')});`
      );
    }
    sqlLines.push('COMMIT;');
    const sqlFile = '/tmp/build_krishna_fts5.sql';
    fs.writeFileSync(sqlFile, sqlLines.join('\n'));
    execFileSync('sqlite3', [DB_PATH], { input: fs.readFileSync(sqlFile), maxBuffer: 64 * 1024 * 1024 });
    console.log(`Built SQLite FTS5 table knowledge_fts inside ${DB_PATH} (${docs.length} docs indexed).`);
  }
}

main();
