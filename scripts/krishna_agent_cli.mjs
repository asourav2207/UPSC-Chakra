#!/usr/bin/env node
/**
 * Krishna Super Agent CLI — Unified Single-Prompt Router across all UPSC Chakra Skills & DB
 * Routes natural language prompts across Coach, Topic/Mains Tutor, History Optional, Daily Briefing, and Reference DB.
 */
import { execFileSync, execSync } from 'child_process';
import path from 'path';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const CLI = path.join(ROOT, 'scripts', 'chakra_db_cli.mjs');
const DB_PATH = path.join(ROOT, 'db', 'upsc_chakra.db');
const prompt = process.argv.slice(2).join(' ').trim();

if (!prompt) {
  console.log('Usage: node scripts/krishna_agent_cli.mjs "<any UPSC study, DB, PYQ, Mains, History Optional, or Daily Digest prompt>"');
  process.exit(0);
}

const low = prompt.toLowerCase();
const runCli = (args) => execFileSync('node', [CLI, ...args], { stdio: 'inherit' });
const sqlEsc = (v) => `'${String(v).replace(/'/g, "''")}'`;

if (/(daily digest|today|routine|schedule|briefing|email)/i.test(low)) {
  runCli(['daily-digest', '--date', new Date().toISOString().slice(0, 10)]);
} else if (/(history optional|ashoka|map site|shruti|nausheen|historiography)/i.test(low)) {
  const term = prompt.replace(/history optional|maps?|pyqs?|search|show|open/gi, '').trim() || 'summary';
  if (/summary|overview/i.test(low)) runCli(['history', 'summary']);
  else runCli(['history', 'pyqs', '--search', term, '--limit', '10']);
} else if (/(pyq|question|prelims|csat)/i.test(low)) {
  const yr = (low.match(/\b(20[0-2]\d)\b/) || [])[1];
  const args = ['pyq', '--limit', '10'];
  if (yr) args.push('--year', yr);
  if (/prelims/i.test(low)) args.push('--paper', 'Prelims GS');
  runCli(args);
} else if (/(current affairs|news|ca|mcqs?|indian express)/i.test(low)) {
  runCli(['ca', '--live', '--limit', '10']);
} else if (/(mains|rubric|evaluate|grade)/i.test(low)) {
  const paper = (prompt.match(/GS\s*[1-4]|Essay/i) || ['GS 2'])[0].toUpperCase().replace(/\s+/, ' ');
  runCli(['mains', paper]);
} else {
  const terms = low
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['show', 'open', 'tell', 'about', 'explain', 'search', 'find', 'give', 'from', 'the', 'and', 'for', 'with'].includes(w));
  if (terms.length) {
    const conds = terms.map((t) => `(LOWER(book_title || ' ' || title || ' ' || core_summary) LIKE ${sqlEsc('%' + t + '%')})`).join(' AND ');
    let hits = JSON.parse(execSync(`sqlite3 -json "${DB_PATH}" "SELECT book_title, ch_num, title, offline_url, SUBSTR(core_summary, 1, 220) AS summary FROM reference_chapters WHERE ${conds} LIMIT 5"`, { encoding: 'utf8' }) || '[]');
    if (!hits.length) {
      const orConds = terms.map((t) => `(LOWER(title || ' ' || core_summary) LIKE ${sqlEsc('%' + t + '%')})`).join(' OR ');
      hits = JSON.parse(execSync(`sqlite3 -json "${DB_PATH}" "SELECT book_title, ch_num, title, offline_url, SUBSTR(core_summary, 1, 220) AS summary FROM reference_chapters WHERE ${orConds} LIMIT 5"`, { encoding: 'utf8' }) || '[]');
    }
    if (hits.length) {
      console.log('# Krishna Super Agent — Standard Book & Knowledge DB Matches\n');
      for (const h of hits) {
        console.log(`- **${h.book_title} · Ch.${h.ch_num}: ${h.title}**\n  Link: ${h.offline_url}\n  Summary: ${h.summary}\n`);
      }
    }
  }
  const bestToken = terms.filter((t) => !['laxmikanth', 'spectrum', 'shankar', 'vivek', 'ncert', 'book', 'chapter'].includes(t))[0] || terms[0] || prompt;
  runCli(['topic', bestToken]);
}
