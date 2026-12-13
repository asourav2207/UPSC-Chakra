#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { execFileSync } from 'child_process';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const DB_PATH = path.join(ROOT, 'db', 'upsc_chakra.db');
const OUT_PATH = path.join(ROOT, 'src', 'data', 'knowledge_texts.json.gz');

function queryJson(sql) {
  const out = execFileSync('sqlite3', ['-json', DB_PATH, sql], { maxBuffer: 64 * 1024 * 1024 }).toString('utf8').trim();
  return out ? JSON.parse(out) : [];
}

const refRows = queryJson(
  `SELECT id, SUBSTR(full_text, 1, 18000) AS fullText FROM reference_chapters`
);
const sarRows = queryJson(
  `SELECT id, title, subject, unit_folder, lecture_title, kind, pdf_url, offline_url, micro_topic_id, insights_json FROM sarrthi_resources`
);

const refTexts = {};
for (const r of refRows) {
  refTexts[r.id] = r.fullText || '';
}

const sarTexts = {};
for (const s of sarRows) {
  let parsed = {};
  try { parsed = JSON.parse(s.insights_json || '{}'); } catch {}
  sarTexts[s.id] = {
    id: s.id,
    title: s.title,
    subject: s.subject,
    unit: s.unit_folder,
    kind: s.kind,
    portalUrl: s.pdf_url,
    offlineUrl: s.offline_url,
    microTopicId: s.micro_topic_id,
    coreSummary: parsed.coreSummary || '',
    keyConcepts: parsed.keyConcepts || [],
    prelimsFacts: parsed.prelimsFacts || [],
    mainsApplications: parsed.mainsApplications || [],
    excerpt: parsed.excerpt || '',
    fullText: String(parsed.fullText || parsed.excerpt || '').slice(0, 15000),
  };
}

const payload = JSON.stringify({
  generatedAt: new Date().toISOString(),
  refCount: refRows.length,
  sarCount: sarRows.length,
  refTexts,
  sarTexts,
});
const gz = zlib.gzipSync(Buffer.from(payload, 'utf8'), { level: 9 });
fs.writeFileSync(OUT_PATH, gz);
console.log(`Wrote ${OUT_PATH}: raw=${(payload.length / 1e6).toFixed(2)} MB, gz=${(gz.length / 1e6).toFixed(2)} MB (${refRows.length} refs, ${sarRows.length} sarrthi docs)`);
