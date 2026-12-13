#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT, 'db', 'upsc_chakra.db');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const LIVE_URL = 'https://upsc-chakra.netlify.app';

function readJson(rel) {
  const full = path.join(DATA_DIR, rel);
  return fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, 'utf8')) : null;
}

function sqlJson(sql) {
  if (!fs.existsSync(DB_PATH)) return [];
  const out = execFileSync('sqlite3', ['-json', DB_PATH, sql], { encoding: 'utf8' });
  return out.trim() ? JSON.parse(out) : [];
}

function sqlEsc(val = '') {
  return `'${String(val).replace(/'/g, "''")}'`;
}

function todayIST() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function tomorrowIST() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(now);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveDocLink(offlineUrl, remoteUrl) {
  if (remoteUrl && /^https?:\/\//i.test(remoteUrl)) return remoteUrl;
  if (offlineUrl && offlineUrl.startsWith('/')) return `${LIVE_URL}${offlineUrl}`;
  return LIVE_URL;
}

function parseFlags(argv) {
  const args = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        flags[k] = next;
        i++;
      } else {
        flags[k] = true;
      }
    } else {
      args.push(a);
    }
  }
  return { args, flags };
}

async function cmdDailyDigest(flags) {
  const roadmap = readJson('roadmap.json') || { days: [] };
  const discussions = readJson('topic_discussions.json') || { topics: [] };
  const analytics = readJson('pyq_analytics.json') || {};
  const targetDate = flags.date || (todayIST() < roadmap.startDate ? roadmap.startDate : todayIST());
  const dayObj =
    roadmap.days.find((d) => d.date === targetDate) ||
    roadmap.days[0];

  if (!dayObj) {
    console.error('No roadmap day found.');
    process.exit(1);
  }

  // Optionally refresh CA live from cloud API or local script before digest
  let caData = readJson('current_affairs.json') || { items: [], magazines: [] };
  if (flags.live) {
    try {
      const r = await fetch(`${LIVE_URL}/api/refresh-ca`, { method: 'POST' });
      if (r.ok) {
        const fresh = await r.json();
        if (fresh?.items?.length) caData = fresh;
      }
    } catch {
      // Fallback to SQLite/local JSON gracefully
    }
  }

  // Query SQLite for CA + Magazines + Topics + PYQs
  const dbCa = sqlJson('SELECT id, source, category, title, summary, url, pub_date, paper, subject, micro_topic_id, mcq_json FROM current_affairs LIMIT 12');
  const dbMags = sqlJson('SELECT id, provider, title, issue_date, pdf_url, offline_url, paper, subject, excerpt FROM digital_magazines LIMIT 4');

  const caItems = (caData.items?.length ? caData.items : dbCa.map((c) => ({ ...c, microTopicId: c.micro_topic_id, mcq: JSON.parse(c.mcq_json || '{}') }))).slice(0, 5);
  const mags = caData.magazines?.length ? caData.magazines.slice(0, 3) : dbMags;

  // Gather associated materials for today's micro-topics
  const mtIds = [...new Set((dayObj.slots || []).map((s) => s.microTopicId).filter(Boolean))];
  const topicBundles = mtIds.map((id) => discussions.topics.find((t) => t.id === id)).filter(Boolean);

  // Pull 3 linked PYQs from SQLite across today's micro-topics
  const inClause = mtIds.length ? mtIds.map(sqlEsc).join(',') : "'PRE-POL-01'";
  const linkedPyqs = sqlJson(
    `SELECT id, year, paper, subject, micro_topic_id, question_type, difficulty, stem FROM pyq_questions WHERE micro_topic_id IN (${inClause}) ORDER BY year DESC LIMIT 5`
  );

  const topperCopies = topicBundles
    .flatMap((tb) => tb.topperCopies || [])
    .filter((c, i, arr) => arr.findIndex((x) => x.filename === c.filename) === i)
    .slice(0, 4);

  const ncerts = topicBundles
    .flatMap((tb) => tb.ncertExtracts || [])
    .filter((n, i, arr) => arr.findIndex((x) => x.id === n.id) === i)
    .slice(0, 4);

  const tgNotes = topicBundles
    .flatMap((tb) => tb.topperTelegramNotes || [])
    .slice(0, 4);

  const slotNotes = (dayObj.slots || [])
    .flatMap((s) => s.classNotes || [])
    .filter((n, i, arr) => arr.findIndex((x) => (x.offlineUrl || x.title) === (n.offlineUrl || n.title)) === i)
    .slice(0, 8);

  const slotRefChapters = (dayObj.slots || [])
    .flatMap((s) => s.refChapters || [])
    .filter((r, i, arr) => arr.findIndex((x) => x.id === r.id) === i)
    .slice(0, 8);

  const slotTests = (dayObj.slots || [])
    .flatMap((s) => s.matchingTests || [])
    .filter((t, i, arr) => arr.findIndex((x) => (x.offlineUrl || x.title) === (t.offlineUrl || t.title)) === i)
    .slice(0, 6);

  const forecasts2027 = (analytics.predictions2027 || []).slice(0, 4);

  if (flags.html) {
    const slotRows = (dayObj.slots || [])
      .map(
        (s) => `
      <tr>
        <td style="padding:10px 12px;border:1px solid #e2e8f0;font-weight:700;color:#312e81;white-space:nowrap;">${escapeHtml(s.timeRangeIST)}<br><span style="font-size:11px;color:#64748b;font-weight:500;">${s.durationMin} mins · ${escapeHtml(s.kind)}</span></td>
        <td style="padding:10px 12px;border:1px solid #e2e8f0;">
          <div style="font-weight:700;color:#0f172a;">${escapeHtml(s.subject)} (${escapeHtml(s.microTopicId)})</div>
          <div style="font-size:13px;color:#334155;margin-top:3px;">${escapeHtml(s.title)}</div>
          ${(s.classNotes || []).length ? `<div style="font-size:12px;color:#4f46e5;margin-top:5px;"><strong>Class Notes/Handouts:</strong> ${escapeHtml(s.classNotes.slice(0, 3).map((n) => n.title).join(' | '))}</div>` : ''}
          ${(s.refChapters || []).length ? `<div style="font-size:12px;color:#065f46;margin-top:4px;"><strong>Ref Chapters:</strong> ${escapeHtml(s.refChapters.slice(0, 3).map((c) => `${c.bookTitle.split('—')[0].trim()} Ch.${c.chNum}: ${c.title}`).join(' | '))}</div>` : ''}
          ${(s.bookChapters || []).length ? `<div style="font-size:12px;color:#065f46;margin-top:5px;"><strong>Books:</strong> ${escapeHtml(s.bookChapters.join(' | '))}</div>` : ''}
        </td>
        <td style="padding:10px 12px;border:1px solid #e2e8f0;white-space:nowrap;">
          <a href="${escapeHtml(String(s.linkUrl || '').startsWith('#') ? LIVE_URL : (s.linkUrl || LIVE_URL))}" style="display:inline-block;background:#4f46e5;color:#fff;padding:6px 11px;border-radius:6px;text-decoration:none;font-size:12px;font-weight:600;">${escapeHtml(s.linkLabel || 'Open')}</a>
        </td>
      </tr>`
      )
      .join('');

    const ncertHtml = ncerts
      .map(
        (n) => `<li style="margin-bottom:8px;">
          <strong>${escapeHtml(n.bookTitle)} · Ch ${n.chapterNum}: ${escapeHtml(n.title)}</strong>
          (<a href="${escapeHtml(resolveDocLink(n.offlineUrl, n.sourceUrl))}">Open Official NCERT PDF</a>)<br>
          <span style="font-size:12.5px;color:#475569;">${escapeHtml((n.excerpt || '').slice(0, 220))}...</span>
        </li>`
      )
      .join('');

    const caHtml = caItems
      .map((c) => {
        const mcq = c.mcq || {};
        const stmts = (mcq.statements || []).map((st) => `<div style="margin:3px 0;font-size:12.5px;color:#334155;">${escapeHtml(st)}</div>`).join('');
        return `<div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:10px;background:#f8fafc;">
          <div style="font-size:11px;font-weight:700;color:#4f46e5;text-transform:uppercase;">${escapeHtml(c.source)} · ${escapeHtml(c.paper)} · ${escapeHtml(c.subject)}</div>
          <div style="font-weight:700;font-size:14px;margin:4px 0;"><a href="${escapeHtml(c.url || LIVE_URL)}" style="color:#0f172a;text-decoration:none;">${escapeHtml(c.title)}</a></div>
          <p style="font-size:12.5px;color:#475569;margin:4px 0 8px;">${escapeHtml((c.summary || '').slice(0, 220))}</p>
          ${mcq.stem ? `<div style="background:#fff;padding:10px;border-radius:6px;border:1px solid #cbd5e1;">
            <div style="font-weight:600;font-size:12.5px;margin-bottom:4px;">Prospective Prelims MCQ: ${escapeHtml(mcq.stem)}</div>
            ${stmts}
            <div style="font-size:12px;color:#059669;margin-top:6px;"><strong>Answer: (${escapeHtml((mcq.recommendedOption || 'd').toUpperCase())})</strong> · ${escapeHtml(mcq.explanation || '')}</div>
          </div>` : ''}
        </div>`;
      })
      .join('');

    const pyqHtml = linkedPyqs
      .map(
        (q) => `<li style="margin-bottom:8px;"><strong>[${q.year} · ${escapeHtml(q.paper)} · ${escapeHtml(q.difficulty || 'Moderate')}]</strong> ${escapeHtml((q.stem || '').slice(0, 240))}</li>`
      )
      .join('');

    const tgHtml = tgNotes
      .map(
        (t) => `<li style="margin-bottom:6px;"><strong>${escapeHtml(t.channel)}</strong> (${escapeHtml(t.author)}): ${escapeHtml((t.docTitle ? `[PDF: ${t.docTitle}] ` : '') + (t.text || '').slice(0, 190))}</li>`
      )
      .join('');

    const html = `<!DOCTYPE html>
<html>
<body style="font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;background:#f1f5f9;margin:0;padding:24px;color:#0f172a;">
  <div style="max-width:740px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:linear-gradient(125deg,#1e1b4b,#4338ca);color:#ffffff;padding:24px 28px;">
      <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#c7d2fe;font-weight:700;">UPSC Chakra · यूपीएससी चक्र · Daily Routine & Study Kit</div>
      <h1 style="margin:6px 0 8px;font-size:22px;">Day ${dayObj.dayNum} (${escapeHtml(dayObj.date)}, ${escapeHtml(dayObj.weekday)}${dayObj.isWeekend ? ' · Weekend 1.5x' : ''})</h1>
      <p style="margin:0;color:#e0e7ff;font-size:13.5px;">${escapeHtml(dayObj.phase)} · Total Target: ${Math.round(dayObj.totalMinutes / 60)} Hours (${dayObj.lectureMinutes}m Lectures + ${dayObj.refMinutes}m Ref Books & PYQs)</p>
      <div style="margin-top:14px;">
        <a href="${LIVE_URL}" style="display:inline-block;background:#fde68a;color:#1e1b4b;padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px;text-decoration:none;">Open Live UPSC Chakra Dashboard</a>
      </div>
    </div>

    <div style="padding:24px 28px;">
      <h2 style="font-size:16px;margin:0 0 12px;color:#1e1b4b;">1. Hour-by-Hour Execution Routine</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:22px;">
        <thead>
          <tr style="background:#f8fafc;">
            <th style="padding:9px 12px;border:1px solid #e2e8f0;text-align:left;">IST Slot</th>
            <th style="padding:9px 12px;border:1px solid #e2e8f0;text-align:left;">Topic &amp; Reference Chapters</th>
            <th style="padding:9px 12px;border:1px solid #e2e8f0;text-align:left;">Action</th>
          </tr>
        </thead>
        <tbody>${slotRows}</tbody>
      </table>

      <h2 style="font-size:16px;margin:0 0 10px;color:#1e1b4b;">2. Associated NCERT Extractions &amp; Topper Insights</h2>
      <ul style="padding-left:18px;font-size:13px;line-height:1.55;margin-bottom:16px;">${ncertHtml || '<li>Check Topic Discussion Hub for mapped NCERT PDFs.</li>'}</ul>
      ${tgHtml ? `<div style="background:#eef2ff;padding:12px 16px;border-radius:8px;margin-bottom:20px;"><div style="font-weight:700;font-size:13px;color:#312e81;margin-bottom:6px;">Topper Telegram Notes (Rank ≤10, 2022–2025)</div><ul style="padding-left:18px;margin:0;font-size:12.5px;">${tgHtml}</ul></div>` : ''}

      <h2 style="font-size:16px;margin:0 0 10px;color:#1e1b4b;">3. Today's Linked UPSC PYQs (${linkedPyqs.length})</h2>
      <ul style="padding-left:18px;font-size:13px;line-height:1.55;margin-bottom:20px;">${pyqHtml}</ul>

      <h2 style="font-size:16px;margin:0 0 10px;color:#1e1b4b;">4. Daily Current Affairs &amp; Prospective Prelims MCQs</h2>
      ${caHtml}

      ${mags.length ? `<h2 style="font-size:16px;margin:18px 0 10px;color:#1e1b4b;">5. Indian Express Digital Plus Special Issues</h2>
      <ul style="padding-left:18px;font-size:13px;">${mags.map((m) => `<li><strong>${escapeHtml(m.title)}</strong> (${escapeHtml(m.paper)}) — <a href="${escapeHtml(m.pdf_url || m.pdfUrl || LIVE_URL)}">Read Issue PDF</a></li>`).join('')}</ul>` : ''}
    </div>

    <div style="background:#f8fafc;padding:14px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      Generated cleanly by UPSC Chakra DB &amp; Insights Engine · <a href="https://github.com/asourav2207/UPSC-Chakra">GitHub Repo</a> · <a href="${LIVE_URL}">Live Web App</a>
    </div>
  </div>
</body>
</html>`;

    if (flags.out) {
      fs.mkdirSync(path.dirname(path.resolve(flags.out)), { recursive: true });
      fs.writeFileSync(path.resolve(flags.out), html, 'utf8');
      console.log(`Wrote HTML digest for Day ${dayObj.dayNum} (${dayObj.date}) -> ${path.resolve(flags.out)}`);
    } else {
      console.log(html);
    }
    return;
  }

  // Plain / Markdown CLI output
  const modLabel = (dayObj.activeModules || []).join(' + ') || dayObj.phase || 'Dual-Module Track';
  const md = [
    `# UPSC Chakra Daily Kit — Day ${dayObj.dayNum} (${dayObj.date}, ${dayObj.weekday})`,
    `Active Parallel (≤2): ${modLabel} | Target: ${Math.round((dayObj.totalMinutes / 60) * 10) / 10}h (${dayObj.lectureMinutes}m Lectures + ${dayObj.refMinutes}m Notes, Books & PYQs)`,
    '',
    '## Hourly Routine',
    ...(dayObj.slots || []).map(
      (s) => `- **${s.timeRangeIST}** (${s.durationMin}m): [${s.subject}] ${s.title}${s.unitDetail ? ` | ${s.unitDetail}` : ''}`
    ),
    '',
    `## Attached Sarrthi Class Notes & Handouts (${slotNotes.length})`,
    ...slotNotes.map((n) => `- ${n.title} (${resolveDocLink(n.offlineUrl, n.portalUrl)})`),
    '',
    `## Aligned Split Reference Book Chapters (${slotRefChapters.length})`,
    ...slotRefChapters.map((c) => `- ${c.bookTitle} · Ch.${c.chNum}: ${c.title} (${resolveDocLink(c.offlineUrl, '')}) — ${c.coreSummary || ''}`),
    ...(slotTests.length ? ['', `## Aligned Sarrthi Assignments & PYQ Sheets (${slotTests.length})`, ...slotTests.map((t) => `- ${t.title} (${resolveDocLink(t.offlineUrl, t.portalUrl)})`)] : []),
    '',
    `## Associated Materials (${ncerts.length} NCERTs, ${linkedPyqs.length} PYQs, ${caItems.length} Live CA MCQs)`,
    ...ncerts.map((n) => `- NCERT: ${n.bookTitle} Ch ${n.chapterNum} (${resolveDocLink(n.offlineUrl, n.sourceUrl)})`),
    ...linkedPyqs.map((q) => `- PYQ [${q.year} ${q.paper}]: ${(q.stem || '').slice(0, 140)}`),
    ...caItems.map((c) => `- CA [${c.source}]: ${c.title}`),
    ...(forecasts2027.length ? ['', '## 2027 High-Yield Topic Signals', ...forecasts2027.map((f) => `- **${f.microTopicId}** (${f.probabilityScore}% · ${f.subject}): ${f.predictedPrompt || f.topSubPoint || f.title}`)] : []),
  ].join('\n');

  if (flags.out) {
    fs.writeFileSync(path.resolve(flags.out), md, 'utf8');
    console.log(`Wrote Markdown digest -> ${path.resolve(flags.out)}`);
  } else {
    console.log(md);
  }
}

function cmdTopic(args) {
  const q = args.join(' ').trim().toLowerCase();
  const discussions = readJson('topic_discussions.json') || { topics: [] };
  const matches = discussions.topics.filter(
    (t) =>
      !q ||
      t.id.toLowerCase() === q ||
      t.title.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      (t.subPoints || []).some((s) => s.toLowerCase().includes(q))
  );
  const top = matches[0];
  if (!top) {
    console.log(`No topic found for "${q}".`);
    return;
  }
  console.log(JSON.stringify({
    matchedTopics: matches.length,
    topic: {
      id: top.id,
      paper: top.paper,
      subject: top.subject,
      title: top.title,
      pairedWith: top.pairedWith,
      synthesizedBrief: top.synthesizedBrief,
      studyDirective: top.studyDirective,
      bookChapters: top.bookChapters,
      sarrthiTotal: top.sarrthiTotal,
      sarrthiResourcesCount: (top.sarrthiResources || []).length,
      sarrthiResources: (top.sarrthiResources || []).slice(0, 10).map((sr) => ({
        id: sr.id,
        title: sr.title,
        subject: sr.subject,
        unit: sr.unit,
        kind: sr.kind,
        pdf: resolveDocLink(sr.offlineUrl, sr.portalUrl),
        coreSummary: sr.coreSummary,
      })),
      referenceChaptersCount: (top.referenceChapters || []).length,
      referenceChapterIds: (top.referenceChapters || []).slice(0, 12),
      ncertExtracts: (top.ncertExtracts || []).map((n) => ({
        bookTitle: n.bookTitle,
        chapterNum: n.chapterNum,
        title: n.title,
        pdf: resolveDocLink(n.offlineUrl, n.sourceUrl),
        excerpt: (n.excerpt || '').slice(0, 320),
      })),
      topperTelegramNotes: (top.topperTelegramNotes || []).slice(0, 5),
      topperCopies: (top.topperCopies || []).slice(0, 5),
      currentAffairsAndPib: (top.currentAffairsAndPib || []).slice(0, 5),
      samplePyqs: top.samplePyqs || [],
    },
  }, null, 2));
}

function cmdPyq(flags) {
  const clauses = [];
  if (flags.paper) clauses.push(`paper = ${sqlEsc(flags.paper)}`);
  if (flags.year) clauses.push(`year = ${Number(flags.year)}`);
  if (flags.topic) clauses.push(`(micro_topic_id = ${sqlEsc(flags.topic)} OR LOWER(stem) LIKE ${sqlEsc('%' + flags.topic.toLowerCase() + '%')})`);
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = Number(flags.limit || 10);
  const rows = sqlJson(
    `SELECT id, year, paper, subject, micro_topic_id, question_type, difficulty, stem, statements_json, options_json FROM pyq_questions ${where} ORDER BY year DESC LIMIT ${limit}`
  );
  console.log(JSON.stringify({ count: rows.length, results: rows }, null, 2));
}

function cmdMains(args, flags) {
  const analysis = readJson('topper_copies_analysis.json') || { subjects: [] };
  const q = args.join(' ').trim().toLowerCase();
  if (flags.list || !q) {
    console.log(JSON.stringify(
      analysis.subjects.map((s) => ({
        id: s.id,
        paper: s.paper,
        topScoringBand: s.topScoringBand,
        introFormula: s.introFormula,
        visualDevice: s.visualDevice,
        conclusionFormula: s.conclusionFormula,
        exemplarExcerpt: s.exemplarExcerpt,
        copiesCount: (s.copies || []).length,
      })),
      null,
      2
    ));
    return;
  }
  const subj = analysis.subjects.find((s) => s.id.toLowerCase().includes(q) || s.paper.toLowerCase().includes(q)) || analysis.subjects[0];
  console.log(JSON.stringify(subj, null, 2));
}

function cmdHistory(args, flags) {
  const hist = readJson('history_optional.json') || {};
  const sub = (args[0] || 'summary').toLowerCase();
  if (sub === 'pyqs') {
    const q = (flags.search || '').toLowerCase();
    const list = (hist.pyqs || []).filter((p) => !q || p.question.toLowerCase().includes(q)).slice(0, Number(flags.limit || 15));
    console.log(JSON.stringify({ total: hist.pyqs?.length || 0, results: list }, null, 2));
    return;
  }
  if (sub === 'modules') {
    console.log(JSON.stringify(hist.modules || [], null, 2));
    return;
  }
  if (sub === 'ncert') {
    console.log(JSON.stringify((hist.ncertExtracts || []).map((n) => ({ id: n.id, bookTitle: n.bookTitle, ch: n.chapterNum, title: n.title, pdf: resolveDocLink(n.offlineUrl, n.sourceUrl) })), null, 2));
    return;
  }
  console.log(JSON.stringify({
    modules: (hist.modules || []).length,
    officialPapers: (hist.papers || []).length,
    extractedPyqs: (hist.pyqs || []).length,
    ncertChapters: (hist.ncertExtracts || []).length,
    topperInsights: hist.topperInsights || [],
    telegramNotesCount: (hist.telegramNotes || []).length,
  }, null, 2));
}

async function cmdCa(flags) {
  if (flags.live) {
    try {
      const r = await fetch(`${LIVE_URL}/api/refresh-ca`, { method: 'POST' });
      if (r.ok) {
        const fresh = await r.json();
        console.log(JSON.stringify({
          source: 'live-netlify-api',
          generatedAt: fresh.generatedAt,
          totalItems: fresh.totalItems,
          magazines: (fresh.magazines || []).slice(0, 6),
          items: (fresh.items || []).slice(0, Number(flags.limit || 10)),
        }, null, 2));
        return;
      }
    } catch {
      // Fallback below
    }
  }
  const limit = Number(flags.limit || 10);
  const items = sqlJson(`SELECT source, category, title, summary, url, paper, subject, micro_topic_id FROM current_affairs LIMIT ${limit}`);
  const mags = sqlJson(`SELECT title, pdf_url, paper, subject FROM digital_magazines LIMIT 6`);
  console.log(JSON.stringify({ source: 'local-sqlite-db', magazines: mags, items }, null, 2));
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { args, flags } = parseFlags(rest);
  if (!cmd || cmd === 'help' || cmd === '--help') {
    console.log(`UPSC Chakra DB & Automation CLI
Commands:
  daily-digest [--date YYYY-MM-DD] [--html] [--live] [--out FILE]
  topic <query_or_id>
  pyq [--paper "..."] [--year 2025] [--topic "..."] [--limit 10]
  mains [GS 1 | GS 2 | GS 3 | GS 4 Theory | GS 4 Case Studies | Essay]
  history [summary | modules | pyqs --search "..." | ncert]
  ca [--limit 10] [--live]`);
    return;
  }
  if (cmd === 'daily-digest') await cmdDailyDigest(flags);
  else if (cmd === 'topic') cmdTopic(args);
  else if (cmd === 'pyq') cmdPyq(flags);
  else if (cmd === 'mains') cmdMains(args, flags);
  else if (cmd === 'history') cmdHistory(args, flags);
  else if (cmd === 'ca') await cmdCa(flags);
  else {
    console.error(`Unknown command: ${cmd}`);
    process.exit(1);
  }
}

main();
