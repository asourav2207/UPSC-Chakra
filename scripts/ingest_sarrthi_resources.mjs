#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { execFileSync, execSync } from 'child_process';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const OUT_DIR = '/Users/adityasourav/.gemini/antigravity/brain/eb783253-2992-4d89-8f5c-91e30b9cfd1f/browser_sandbox/outputs';
const SANDBOX_DL_DIR = '/Users/adityasourav/.gemini/antigravity/brain/a7d8e443-68fe-4dd6-b90c-e5fc98dad84d/browser_sandbox/downloads';
const USER_DL_DIR = '/Users/adityasourav/Downloads';
const SARRTHI_LIB_DIR = path.join(ROOT, 'offline-library', 'sarrthi');
const DB_PATH = path.join(ROOT, 'db', 'upsc_chakra.db');

fs.mkdirSync(SARRTHI_LIB_DIR, { recursive: true });

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readStep = (name) => {
  const p = path.join(OUT_DIR, name);
  if (!fs.existsSync(p)) return null;
  try { return readJson(p); } catch { return null; }
};

const syllabus = readJson(path.join(ROOT, 'src/data/syllabus.json'));
const refBooks = readJson(path.join(ROOT, 'src/data/reference_books.json'));
const existingSarrthi = readJson(path.join(ROOT, 'src/data/sarrthi.json'));
const topicDiscussions = readJson(path.join(ROOT, 'src/data/topic_discussions.json'));

function slugify(str) {
  return String(str || 'untitled')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72) || 'doc';
}

function unwrapPdf(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let clean = rawUrl.trim().replace(/[\\\u0026]+$/, '');
  const m = clean.match(/[?&]pdf=([^&]+)/);
  if (m) clean = decodeURIComponent(m[1]);
  return clean;
}

function canonKey(u) {
  const clean = unwrapPdf(u);
  const gm = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gm) return `gdrive:${gm[1]}`;
  return clean.split('?')[0].split('#')[0];
}

function isHindiOnly(title) {
  const t = String(title || '').trim();
  if (!t) return false;
  return /^(?:\(\s*hindi\s*\)|hindi\s*[-–—_:]|hindi\s+medium)/i.test(t) ||
    /\bhindi\s+notes\b|\(\s*hindi\s*\)/i.test(t);
}

// ============================================================================
// 1. Collect ALL crawled English Sarrthi resources (450+ URLs) + Local Downloads
// ============================================================================
const geoCards = [];
const step449 = readStep('step_449.json');
if (step449?.value?.rawText) {
  const lines = step449.value.rawText.split('\n').map(s => s.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === 'View Now' && i >= 3) {
      geoCards.push({ section: lines[i - 3], title: lines[i - 2], lang: lines[i - 1] });
    }
  }
}

const freeCards = [];
const step465 = readStep('step_465.json');
if (step465?.value?.bodyText) {
  const lines = step465.value.bodyText.split('\n').map(s => s.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === 'View Now' && i >= 3) {
      freeCards.push({ section: lines[i - 3], title: lines[i - 2], lang: lines[i - 1] });
    }
  }
}

const ecoAssignIdxTitles = {
  0: 'English - Economy Assignment - 1 - Questions',
  1: 'English - Economy Assignment - 1 - Solutions',
  4: 'English - Economy Assignment - 2 - Questions',
  5: 'English - Economy Assignment - 2 - Solutions',
  8: 'English - Economy Assignment - 3 - Questions',
  9: 'English - Economy Assignment - 3 - Solutions',
  12: 'English - Economy Assignment - 4 - Questions',
  13: 'English - Economy Assignment - 4 - Solutions',
  16: 'English - Economy Assignment - 5 - Questions',
  17: 'English - Economy Assignment - 5 - Solutions',
};

function stepMeta(fNum) {
  if (fNum >= 112 && fNum <= 124) return { subject: 'Indian Polity', unit: 'English Notes', kind: 'Class Notes PDF' };
  if (fNum >= 126 && fNum <= 128) return { subject: 'Indian Polity', unit: 'Merge PDF', kind: 'Merged Class Notes PDF' };
  if (fNum >= 130 && fNum <= 134) return { subject: 'Indian Polity', unit: 'Assignments', kind: 'Assignment PDF' };
  if (fNum >= 151 && fNum <= 153) return { subject: 'Indian Polity', unit: 'Topic Folders', kind: 'Class Notes PDF' };
  if (fNum >= 159 && fNum <= 169) return { subject: 'Modern Indian History', unit: 'English Class Handouts', kind: 'Handout PDF' };
  if (fNum >= 171 && fNum <= 176) return { subject: 'Modern Indian History', unit: 'English Lectures Notes', kind: 'Lecture Notes PDF' };
  if (fNum >= 178 && fNum <= 200) return { subject: 'Modern Indian History', unit: 'English PYQ', kind: 'PYQ PDF' };
  if (fNum >= 202 && fNum <= 204) return { subject: 'Modern Indian History', unit: 'Assignments', kind: 'Assignment PDF' };
  if (fNum >= 206 && fNum <= 221) return { subject: 'Modern Indian History', unit: 'Lectures & Notes', kind: 'Handout / Class Notes PDF' };
  if (fNum >= 231 && fNum <= 235) return { subject: 'Indian Economy', unit: 'Lectures Notes', kind: 'Lecture Notes PDF' };
  if (fNum >= 237 && fNum <= 239) return { subject: 'Indian Economy', unit: 'Assignments', kind: 'Assignment PDF' };
  if (fNum >= 241 && fNum <= 256) return { subject: 'Indian Economy', unit: 'Class Handouts', kind: 'Handout PDF' };
  if (fNum === 260) return { subject: 'MMP Plus - GS 1', unit: 'Society - Lectures & Notes', kind: 'Class Notes PDF' };
  if (fNum >= 264 && fNum <= 276) return { subject: 'MMP Plus - GS 2', unit: 'MMP GS-2', kind: 'Class Notes PDF' };
  if (fNum >= 278 && fNum <= 303) return { subject: 'MMP Plus - GS 3', unit: 'MMP GS-3', kind: 'Class Notes PDF' };
  if (fNum >= 305 && fNum <= 309) return { subject: 'MMP Plus - Essay', unit: 'Essay - Lectures & Notes', kind: 'Class Notes PDF' };
  if (fNum >= 311 && fNum <= 313) return { subject: 'MMP Plus GS - 4', unit: 'Ethics - Lectures & Notes', kind: 'Class Notes PDF' };
  if (fNum >= 315 && fNum <= 317) return { subject: 'Write Smart - GS 3', unit: 'Lectures & Notes', kind: 'Worksheet / Model Notes PDF' };
  if (fNum === 319) return { subject: 'LAWS - GS 3', unit: 'Lectures & Notes', kind: 'LAWS Session PDF' };
  if (fNum >= 321 && fNum <= 336) return { subject: 'Mains Practice Test', unit: 'Practice Test', kind: 'Mains Test PDF' };
  if (fNum >= 344 && fNum <= 348) return { subject: 'Answer writing & Strategy Sessions by Sajal sir', unit: 'Lectures & Notes', kind: 'Strategy / Annotations PDF' };
  if (fNum >= 350 && fNum <= 363) return { subject: 'Mentorship Sessions', unit: 'Mentorship Sessions', kind: 'Mentorship Notes PDF' };
  if (fNum >= 365 && fNum <= 369) return { subject: 'Schedule', unit: 'Course Schedule & Brochure', kind: 'Schedule / Brochure PDF' };
  if (fNum >= 400 && fNum <= 408) return { subject: 'Mentorship Sessions', unit: "Beginners' Kit Class & Notes", kind: 'Mentorship Notes PDF' };
  if (fNum >= 426 && fNum <= 428) return { subject: 'History Free Resources', unit: 'Library - History', kind: 'Free Resource PDF' };
  if (fNum >= 430 && fNum <= 461) return { subject: 'Geography Free Resources', unit: 'Library - Geography', kind: 'Free Resource PDF' };
  if (fNum >= 463 && fNum <= 465) return { subject: 'General Free Resources', unit: 'Library - General', kind: 'Free Resource PDF' };
  return { subject: 'Sarrthi IAS', unit: 'General', kind: 'Note / PDF' };
}

const resourceMap = new Map();
function addResource({ url, portalUrl = '', title = '', subject = '', unit = '', kind = 'Note / PDF', date = '', lectureHint = '', src = '', localSourcePath = '' }) {
  const clean = unwrapPdf(url);
  if (!clean && !localSourcePath) return;
  if (isHindiOnly(title)) return;
  const k = clean ? canonKey(clean) : `local:${slugify(title)}`;
  const prev = resourceMap.get(k) || {
    key: k,
    url: clean,
    portalUrl: portalUrl || (clean.includes('static.pw.live') ? `https://sarrthiias.com/study-v2/notes?pdf=${clean}` : clean),
    title: '',
    subject: '',
    unit: '',
    kind: '',
    date: '',
    lectureHint: '',
    sources: [],
    driveId: clean.match(/\/d\/([a-zA-Z0-9_-]+)/)?.[1] || null,
    localSourcePath: '',
  };
  if (title && (!prev.title || title.length > prev.title.length)) prev.title = title.trim();
  if (subject && !prev.subject) prev.subject = subject;
  if (unit && !prev.unit) prev.unit = unit;
  if (kind && (!prev.kind || prev.kind === 'Note / PDF')) prev.kind = kind;
  if (date && !prev.date) prev.date = date;
  if (lectureHint && !prev.lectureHint) prev.lectureHint = lectureHint;
  if (localSourcePath && !prev.localSourcePath) prev.localSourcePath = localSourcePath;
  if (src && !prev.sources.includes(src)) prev.sources.push(src);
  resourceMap.set(k, prev);
}

// HUD extra URLs discovered earlier
const hud53 = path.join(OUT_DIR, 'step_53_hud.txt');
if (fs.existsSync(hud53)) {
  const m = fs.readFileSync(hud53, 'utf8').match(/https:\/\/drive\.google\.com\/file\/d\/[a-zA-Z0-9_-]+\/view/);
  if (m) {
    addResource({
      url: m[0],
      title: 'Laxmikant Summary Pdf',
      subject: 'General Free Resources',
      unit: 'Laxmikant Summary Pdf',
      kind: 'Free Resource PDF',
      src: 'step_53_hud.txt'
    });
  }
}

const hud208 = path.join(OUT_DIR, 'step_208_hud.txt');
if (fs.existsSync(hud208)) {
  const m = fs.readFileSync(hud208, 'utf8').match(/https:\/\/static\.pw\.live\/[^\s&"'<>]+\.pdf/);
  if (m) {
    addResource({
      url: m[0],
      title: 'Eng - Lecture 31 - History Class Notes',
      subject: 'Modern Indian History',
      unit: 'Lectures & Notes',
      kind: 'Handout / Class Notes PDF',
      date: '12 Dec 2026',
      lectureHint: 'Lecture 31',
      src: 'step_208_hud.txt'
    });
  }
}

const hud311 = path.join(OUT_DIR, 'step_311_hud.txt');
if (fs.existsSync(hud311)) {
  const m = fs.readFileSync(hud311, 'utf8').match(/https:\/\/static\.pw\.live\/[^\s&"'<>]+\.pdf/);
  if (m) {
    addResource({
      url: m[0],
      title: 'Eng - Ethics Case Study / Theory Supplement - Notes',
      subject: 'MMP Plus GS - 4',
      unit: 'Ethics - Lectures & Notes',
      kind: 'Class Notes PDF',
      date: '12 Dec',
      src: 'step_311_hud.txt'
    });
  }
}

const hud344 = path.join(OUT_DIR, 'step_344_hud.txt');
if (fs.existsSync(hud344)) {
  const m = fs.readFileSync(hud344, 'utf8').match(/https:\/\/static\.pw\.live\/[^\s&"'<>]+\.pdf/);
  if (m) {
    addResource({
      url: m[0],
      title: 'Strategy & Answer Writing Session - Sajal Sir Notes',
      subject: 'Answer writing & Strategy Sessions by Sajal sir',
      unit: 'Lectures & Notes',
      kind: 'Strategy / Annotations PDF',
      src: 'step_344_hud.txt'
    });
  }
}

const stepFiles = fs.readdirSync(OUT_DIR)
  .filter(f => /^step_\d+\.json$/.test(f))
  .sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));

for (const f of stepFiles) {
  const fNum = parseInt(f.match(/\d+/)[0]);
  if (fNum < 100) continue;
  const j = readStep(f);
  if (!j || !j.ok) continue;
  const meta = stepMeta(fNum);
  const val = j.value;

  const handleArr = (arr, subO = '', unitO = '', kindO = '') => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const urls = [];
      const u = item.pdfUrl || item.url || item.pdf;
      if (u) urls.push(u);
      if (Array.isArray(item.pdfs)) {
        for (const pu of item.pdfs) if (typeof pu === 'string') urls.push(pu);
      }
      if (!urls.length) continue;
      for (const rawU of urls) {
        let title = item.title || item.name || item.noteTitle || '';
        let unit = unitO || meta.unit;
        let subject = subO || meta.subject;
        let kind = kindO || meta.kind;
        let date = item.date || '';
        let lectureHint = '';

        if (item.classNum != null) {
          title = `Eng - Class - ${item.classNum} - Handout`;
          lectureHint = `Class - ${item.classNum}`;
        }
        if (fNum === 237 && item.idx != null && ecoAssignIdxTitles[item.idx]) {
          title = ecoAssignIdxTitles[item.idx];
        }
        if (fNum === 151 || fNum === 153) {
          unit = item.topic || unit;
          title = item.noteTitle || `Eng - ${unit} - Notes`;
          lectureHint = unit;
        }
        if (fNum === 432 || fNum === 439 || fNum === 443 || (fNum >= 451 && fNum <= 461)) {
          const idx = item.index ?? item.idx;
          if (idx != null && geoCards[idx]) {
            title = geoCards[idx].title;
            unit = geoCards[idx].section;
            if (/mapping/i.test(unit)) kind = 'Mapping PDF';
          }
        }
        if (fNum === 463 || fNum === 465) {
          const idx = item.index ?? item.idx;
          if (idx != null && freeCards[idx]) {
            title = freeCards[idx].title;
            unit = freeCards[idx].section;
          }
        }
        if (fNum === 221 && !title && rawU.includes('195eebd8')) {
          title = 'Eng - Lec 16 - History Handout';
          lectureHint = 'Lecture 16';
        }
        if (fNum === 363 && !title) {
          title = 'How to make One Pager Notes for Mains 2027 - Class Notes';
        }
        if (fNum === 408) {
          if (item.index === 0) title = "Beginners' Kit: Mentorship by Ex-IRS Himanshu Khatri Sir - Class Notes";
          if (item.index === 1) title = "Beginners' Kit: Mentorship by Saloni Ma'am - Class Notes";
        }
        addResource({ url: rawU, portalUrl: item.pdfUrl || item.popupUrl || '', title, subject, unit, kind, date, lectureHint, src: f });
      }
    }
  };

  if (Array.isArray(val)) {
    if (val[0]?.pdfs) {
      for (const grp of val) {
        for (const p of (grp.pdfs || [])) {
          addResource({
            url: p.pdfUrl,
            title: `${grp.module} - Batch 7 PDF`,
            subject: grp.module,
            unit: grp.module,
            kind: 'Schedule / Brochure PDF',
            date: p.date || '',
            src: f
          });
        }
      }
    } else {
      handleArr(val);
    }
  } else if (val && typeof val === 'object') {
    if (fNum === 200) {
      if (val.ch47Url) addResource({ url: val.ch47Url, title: 'CH-47 Notes', subject: 'Modern Indian History', unit: 'English Lectures Notes', kind: 'Lecture Notes PDF', src: f });
      if (val.pyqLast2) handleArr(val.pyqLast2);
    }
    if (fNum === 221 && val.lec16Pdf) {
      addResource({ url: val.lec16Pdf, title: 'Eng - Lec 16 - History Handout', subject: 'Modern Indian History', unit: 'Lectures & Notes', kind: 'Handout / Class Notes PDF', lectureHint: 'Lecture 16', src: f });
    }
    if (fNum === 256 && val.url56) {
      addResource({ url: val.url56, title: 'Eng - Class - 56 - Handout 30th Aug', subject: 'Indian Economy', unit: 'Lectures & Notes', kind: 'Handout PDF', date: '30 Aug', lectureHint: 'Class - 56', src: f });
    }
    if (fNum === 260 && Array.isArray(val.socUrls) && val.socNotesText) {
      // Parse 15 titles in order from socNotesText
      const lines = val.socNotesText.split('\n').map(s => s.trim()).filter(Boolean);
      const cards = [];
      for (let i = 0; i < lines.length; i++) {
        if (lines[i] === 'NOTES' && i + 2 < lines.length) {
          cards.push({ date: lines[i + 1], title: lines[i + 2] });
        }
      }
      val.socUrls.forEach((u, idx) => {
        const card = cards[idx] || {};
        addResource({
          url: u,
          portalUrl: u,
          title: card.title || `Society Class Notes ${idx + 1}`,
          subject: 'MMP Plus - GS 1',
          unit: 'Society - Lectures & Notes',
          kind: 'Class Notes PDF',
          date: card.date || '',
          src: f
        });
      });
    }
    if (fNum === 266) {
      handleArr(val.laws, 'MMP Plus - GS 2', 'Laws', 'Class Notes PDF');
      handleArr(val.socialJustice, 'MMP Plus - GS 2', 'Social Justice', 'Class Notes PDF');
    }
    if (fNum === 268) {
      handleArr(val.writeSmart, 'MMP Plus - GS 2', 'Write Smart', 'Class Notes PDF');
      handleArr(val.governance, 'MMP Plus - GS 2', 'Governance', 'Class Notes PDF');
    }
    if (fNum === 276 && val.polity) handleArr(val.polity, 'MMP Plus - GS 2', 'Polity', 'Class Notes PDF');
    if (fNum === 280 && val.st) handleArr(val.st, 'MMP Plus - GS 3', 'Science and Technology Notes', 'Class Notes PDF');
    if (fNum === 291) {
      handleArr(val.disasterManagementNotes, 'MMP Plus - GS 3', 'Disaster Management Notes', 'Class Notes PDF');
      handleArr(val.environmentNotes, 'MMP Plus - GS 3', 'Environment Notes', 'Class Notes PDF');
    }
    if (fNum === 295 && val.internalSecurityRemaining) handleArr(val.internalSecurityRemaining, 'MMP Plus - GS 3', 'Internal Security Notes', 'Class Notes PDF');
    if (fNum === 301) {
      handleArr(val.agricultureNotes, 'MMP Plus - GS 3', 'Agriculture Notes', 'Class Notes PDF');
      handleArr(val.economyNotes, 'MMP Plus - GS 3', 'Economy Notes', 'Class Notes PDF');
      if (val.orientationPdf) addResource({ url: val.orientationPdf, title: 'GS-3 Orientation Session - Notes', subject: 'MMP Plus - GS 3', unit: 'Orientation Session', kind: 'Class Notes PDF', src: f });
    }
    if (fNum === 309 && val.essayRemaining) handleArr(val.essayRemaining, 'MMP Plus - Essay', 'Essay - Lectures & Notes', 'Class Notes PDF');
    if (fNum === 334 && val.fltCaptured) handleArr(val.fltCaptured, 'Full Length Tests', 'Full Length Tests', 'Mains Test PDF');
    if (fNum === 363 && val.pdfs) handleArr(val.pdfs, 'Mentorship Sessions', 'Mentorship Sessions', 'Mentorship Notes PDF');
    if (fNum === 408 && val.notesPdfs) handleArr(val.notesPdfs, 'Mentorship Sessions', "Beginners' Kit Class & Notes", 'Mentorship Notes PDF');
    if (fNum === 428 && val.historyPdfs) {
      for (const h of val.historyPdfs) {
        addResource({ url: h.url || h.pdfUrl, title: h.text || h.title, subject: 'History Free Resources', unit: 'History Free Resources', kind: 'Free Resource PDF', src: f });
      }
    }
    for (const key of ['extracted', 'captured', 'results', 'class44to54', 'economyPyq', 'lecturesNotes', 'mergeAttachments', 'card1', 'pdfs', 'links']) {
      if (Array.isArray(val[key])) {
        let subO = '', unitO = '', kindO = '';
        if (key === 'economyPyq') { subO = 'Indian Economy'; unitO = 'Economy PYQ'; kindO = 'PYQ PDF'; }
        if (key === 'lecturesNotes') { subO = 'Indian Economy'; unitO = 'Lectures Notes'; kindO = 'Lecture Notes PDF'; }
        if (fNum === 336 && key === 'captured') { subO = 'Mains Practice Test'; unitO = 'Practice Test'; kindO = 'Mains Test PDF'; }
        handleArr(val[key], subO, unitO, kindO);
      }
    }
    if (val.engMergedViewNoteUrl) addResource({ url: val.engMergedViewNoteUrl, title: 'Eng - Polity Merged - Notes', subject: 'Indian Polity', unit: 'Merge PDF', kind: 'Merged Class Notes PDF', src: f });
    if (val.viewNoteUrl && fNum === 130) addResource({ url: val.viewNoteUrl, title: 'English - Polity Assignment - 1 - Questions', subject: 'Indian Polity', unit: 'Assignments', kind: 'Assignment PDF', src: f });
  }
}

// Add the 8 local Economy Foundation Notes PDFs in Downloads (covering any Economy notes not captured directly in step_233)
const localEcoFiles = fs.readdirSync(USER_DL_DIR).filter(f => f.endsWith('.pdf') && /Foundation Notes 2027/i.test(f));
for (const fname of localEcoFiles) {
  const fullP = path.join(USER_DL_DIR, fname);
  const title = fname.replace(/\.docx?|\.pdf| - Google Docs/gi, '').trim();
  const isPyq = /PYQ/i.test(title);
  // Check if a crawled item already exists for this exact topic
  const norm = title.toLowerCase().replace(/\(2027\)|foundation notes 2027|economy|- updated/gi, '').trim();
  const already = [...resourceMap.values()].find(r => r.subject === 'Indian Economy' && r.title.toLowerCase().includes(norm.split(' ')[0]) && r.title.toLowerCase().includes(norm));
  if (already && !already.localSourcePath && fs.existsSync(fullP)) {
    // Only attach if we want, OR add as distinct Foundation Note PDF so both exist cleanly
  }
  addResource({
    url: '',
    portalUrl: '',
    title,
    subject: 'Indian Economy',
    unit: isPyq ? 'Economy PYQ' : 'Foundation Notes 2027',
    kind: isPyq ? 'PYQ PDF' : 'Foundation Notes PDF',
    date: '2026-08-09',
    localSourcePath: fullP,
    src: 'Downloads'
  });
}

// Index pre-downloaded Drive PDFs from SANDBOX_DL_DIR so we reuse local bytes cleanly
const sandboxPdfs = fs.existsSync(SANDBOX_DL_DIR)
  ? fs.readdirSync(SANDBOX_DL_DIR).filter(f => f.endsWith('.pdf') && !/^Hindi_/i.test(f))
  : [];

const sandboxByNorm = new Map();
for (const f of sandboxPdfs) {
  sandboxByNorm.set(slugify(f.replace(/\.pdf$/i, '')), path.join(SANDBOX_DL_DIR, f));
}

// Assign destination paths
const resources = [...resourceMap.values()];
const usedPaths = new Set();
for (const r of resources) {
  const subjDir = slugify(r.subject || 'general');
  let baseSlug = slugify(r.title || 'resource');
  let rel = path.join(subjDir, `${baseSlug}.pdf`);
  let c = 2;
  while (usedPaths.has(rel)) {
    rel = path.join(subjDir, `${baseSlug}-${c++}.pdf`);
  }
  usedPaths.add(rel);
  r.relPath = rel;
  r.destPath = path.join(SARRTHI_LIB_DIR, rel);
  r.offlineUrl = `/offline-library/sarrthi/${rel.split(path.sep).join('/')}`;
  if (!r.localSourcePath && sandboxPdfs.length) {
    const tSlug = slugify((r.title || '').replace(/\.pdf$/i, ''));
    if (sandboxByNorm.has(tSlug)) {
      r.localSourcePath = sandboxByNorm.get(tSlug);
    } else {
      // Partial token match for MAPPING_MANGALWAR etc.
      const m = tSlug.match(/mapping-mangalwar-(\d+)/);
      if (m && sandboxByNorm.has(`mapping-mangalwar-${m[1]}`)) {
        r.localSourcePath = sandboxByNorm.get(`mapping-mangalwar-${m[1]}`);
      }
    }
  }
}

console.log(`Prepared ${resources.length} unique English Sarrthi resources for ingestion.`);

// ============================================================================
// 2. Download / Copy all PDFs safely with %PDF magic verification
// ============================================================================
function isValidPdfFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const stat = fs.statSync(filePath);
  if (stat.size < 800) return false;
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(16);
  fs.readSync(fd, buf, 0, 16, 0);
  fs.closeSync(fd);
  return buf.toString('latin1').includes('%PDF');
}

async function downloadOne(r) {
  if (isValidPdfFile(r.destPath)) return 'cached';
  fs.mkdirSync(path.dirname(r.destPath), { recursive: true });

  if (r.localSourcePath && isValidPdfFile(r.localSourcePath)) {
    fs.copyFileSync(r.localSourcePath, r.destPath);
    return 'copied';
  }

  let targetUrl = r.url;
  if (r.driveId) {
    targetUrl = `https://drive.usercontent.google.com/download?id=${r.driveId}&export=download&confirm=t`;
  }
  if (!targetUrl) return 'no-url';

  try {
    const res = await fetch(targetUrl, {
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' }
    });
    if (!res.ok && r.driveId) {
      // Fallback to uc?export=download
      const res2 = await fetch(`https://drive.google.com/uc?export=download&id=${r.driveId}`, { redirect: 'follow' });
      if (!res2.ok) return `http-${res2.status}`;
      const ab2 = Buffer.from(await res2.arrayBuffer());
      if (!ab2.subarray(0, 32).toString('latin1').includes('%PDF')) return 'not-pdf';
      fs.writeFileSync(r.destPath, ab2);
      return 'downloaded-drive';
    }
    if (!res.ok) return `http-${res.status}`;
    const ab = Buffer.from(await res.arrayBuffer());
    if (!ab.subarray(0, 64).toString('latin1').includes('%PDF')) {
      return 'not-pdf';
    }
    fs.writeFileSync(r.destPath, ab);
    return 'downloaded';
  } catch (e) {
    return 'err';
  }
}

const stats = { cached: 0, copied: 0, downloaded: 0, 'downloaded-drive': 0, failed: 0 };
const queue = [...resources];
const WORKERS = 10;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  while (queue.length) {
    const r = queue.shift();
    const status = await downloadOne(r);
    if (stats[status] !== undefined) stats[status]++;
    else stats.failed++;
    r.downloadStatus = status;
  }
}));
console.log('Download summary:', stats);
const failedList = resources.filter(r => !isValidPdfFile(r.destPath));
if (failedList.length) {
  console.log('Failed items sample:', failedList.map(r => `${r.subject} | ${r.title} | ${r.downloadStatus} | ${r.url.slice(0, 70)}`));
}
const validResources = resources.filter(r => isValidPdfFile(r.destPath));
console.log(`Valid verified PDFs on disk: ${validResources.length} / ${resources.length}`);

// Save intermediate manifest for Swift extractor
const swiftIn = validResources.map(r => ({ key: r.key, path: r.destPath }));
fs.writeFileSync('/tmp/sarrthi_extract_list.json', JSON.stringify(swiftIn));

// ============================================================================
// 3. Batch-extract text via Swift PDFKit
// ============================================================================
const swiftCode = `
import Foundation
import PDFKit

struct InItem: Decodable {
  let key: String
  let path: String
}
struct OutItem: Encodable {
  let key: String
  let pageCount: Int
  let sizeBytes: Int64
  let text: String
}

let inData = try Data(contentsOf: URL(fileURLWithPath: "/tmp/sarrthi_extract_list.json"))
let items = try JSONDecoder().decode([InItem].self, from: inData)
var out: [OutItem] = []
out.reserveCapacity(items.count)
let fm = FileManager.default

for (idx, it) in items.enumerated() {
  let url = URL(fileURLWithPath: it.path)
  let attrs = try? fm.attributesOfItem(atPath: it.path)
  let sizeBytes = (attrs?[.size] as? NSNumber)?.int64Value ?? 0
  guard let doc = PDFDocument(url: url) else {
    out.append(OutItem(key: it.key, pageCount: 0, sizeBytes: sizeBytes, text: ""))
    continue
  }
  let pCount = doc.pageCount
  let maxPages = min(pCount, 35)
  var parts: [String] = []
  parts.reserveCapacity(maxPages)
  for p in 0..<maxPages {
    if let s = doc.page(at: p)?.string, !s.isEmpty {
      parts.append(s)
    }
  }
  // If long doc, sample later pages for better topic indexing
  if pCount > 35 {
    let step = max(1, (pCount - 35) / 10)
    var p = 35
    while p < pCount {
      if let s = doc.page(at: p)?.string, !s.isEmpty { parts.append(s) }
      p += step
    }
  }
  let joined = parts.joined(separator: "\\n")
  let clipped = joined.count > 28000 ? String(joined.prefix(28000)) : joined
  out.append(OutItem(key: it.key, pageCount: pCount, sizeBytes: sizeBytes, text: clipped))
  if (idx + 1) % 50 == 0 {
    fputs("Extracted \\(idx + 1)/\\(items.count)\\n", stderr)
  }
}

let outData = try JSONEncoder().encode(out)
try outData.write(to: URL(fileURLWithPath: "/tmp/sarrthi_pdf_texts.json"))
print("Extracted total: \\(out.count)")
`;
fs.writeFileSync('/tmp/extract_sarrthi_texts.swift', swiftCode);
if (!fs.existsSync('/tmp/sarrthi_pdf_texts.json')) {
  console.log('Running Swift PDFKit extractor...');
  execSync('swift /tmp/extract_sarrthi_texts.swift', { stdio: 'inherit', maxBuffer: 64 * 1024 * 1024 });
} else {
  const prevEx = readJson('/tmp/sarrthi_pdf_texts.json');
  if (!Array.isArray(prevEx) || prevEx.length < validResources.length) {
    console.log('Running Swift PDFKit extractor...');
    execSync('swift /tmp/extract_sarrthi_texts.swift', { stdio: 'inherit', maxBuffer: 64 * 1024 * 1024 });
  } else {
    console.log(`Reusing cached Swift extraction (${prevEx.length} docs).`);
  }
}

const extractedList = readJson('/tmp/sarrthi_pdf_texts.json');
const textByKey = new Map(extractedList.map(x => [x.key, x]));

// ============================================================================
// 4. Generate Knowledge Insights + Accurate Micro-Topic Classification
// ============================================================================
function cleanText(raw) {
  return String(raw || '')
    .replace(/\u0000/g, '')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildInsights(r, rawText) {
  const txt = cleanText(rawText);
  const lines = txt.split('\n').map(l => l.trim()).filter(l => l.length > 18 && l.length < 280 && !/^page\s*\d+|^\d+$|^https?:\/\//i.test(l));

  // Refine Economy Assignments 1-5 generic titles if page 1 has clear title
  if (/Economy Assignment - \d/i.test(r.title) && lines.length > 0) {
    const solLine = lines.find(l => /assignment/i.test(l));
    if (solLine && solLine.length < 90) {
      // keep existing clear label if matched
    }
  }

  const conceptSet = new Set();
  const prelimsFacts = [];
  const mainsApps = [];

  for (const l of lines) {
    if (conceptSet.size < 8 && /^[A-Z][A-Za-z0-9 &,/()-]{3,55}(?:[:\-–]|$)/.test(l)) {
      const head = l.split(/[:\-–]/)[0].trim();
      if (head.length >= 4 && head.length <= 55 && !/sarrthi|foundation|page|assignment|questions|solutions/i.test(head)) {
        conceptSet.add(head);
      }
    }
    if (prelimsFacts.length < 4 && (/\b(1[6-9]\d{2}|20[0-2]\d|Article\s+\d+|Schedule\s+\d+|Act,?\s*\d{4}|Commission|Committee|RBI|GDP|CPI|WPI|Repo|FY\d+)\b/i.test(l)) && !/Copyright|Sarrthi IAS/i.test(l)) {
      prelimsFacts.push(l);
    }
    if (mainsApps.length < 3 && /\b(challenge|reform|significance|impact|framework|governance|ethics|federal|growth|sustainable|inclusion|policy|security|strategy|approach|critically)\b/i.test(l) && l.length > 40) {
      mainsApps.push(l);
    }
  }

  const goodSentences = lines.filter(l => l.length > 35 && !/sarrthi ias|copyright|batch/i.test(l)).slice(0, 4);
  const coreSummary = goodSentences.length
    ? goodSentences.join(' ').slice(0, 420)
    : `${r.title} (${r.subject} — ${r.unit}). Sarrthi IAS batch resource indexed for Prelims & Mains revision.`;

  if (conceptSet.size < 3) {
    for (const tok of r.title.split(/[-–,:&]/).map(s => s.trim()).filter(s => s.length > 3 && !/eng|pdf|class|notes|handout/i.test(s))) {
      conceptSet.add(tok);
    }
  }

  return {
    coreSummary,
    keyConcepts: [...conceptSet].slice(0, 8),
    prelimsFacts: prelimsFacts.slice(0, 4),
    mainsApplications: mainsApps.slice(0, 3),
    excerpt: txt.slice(0, 950),
    fullText: txt
  };
}

// Accurate rule-based classifier for all Sarrthi items (fixes ALL old mis-mappings!)
const MT_BY_ID = new Map(syllabus.microTopics.map(m => [m.id, m]));

function classifyTopic(title, subject, unit = '', kind = '', textSnippet = '') {
  const hay = `${subject} ${unit} ${title} ${textSnippet.slice(0, 800)}`.toLowerCase();
  const s = String(subject || '');

  // Explicit Modern History (fix old EIC Judiciary -> PRE-POL-02 bug!)
  if (s === 'Modern Indian History' || s === 'History Free Resources') {
    if (/\brig\s*vedic|vedic|buddh|jain|maurya|gupta|harappa|indus|ancient\b/i.test(hay)) return 'PRE-HIS-01';
    if (/\bvijayanagara|mughal|sultanate|bhakti|sufi|medieval|maratha empire\b/i.test(hay)) return 'PRE-HIS-02';
    if (/mains|essay|modern world|post.?independence/i.test(kind + ' ' + title)) return 'GS1-HIS-01';
    return 'PRE-HIS-03';
  }

  // Polity & Governance
  if (s === 'Indian Polity' || /laxmikant/i.test(title)) {
    if (/rti|citizen.?s? charter|corruption|lokpal|governance|transparency|e-governance/i.test(hay)) return 'GS2-GOV-01';
    if (/election|rpa|constitutional bodies|statutory|federal|panchayat|municipality|local government|finance commission/i.test(hay)) return 'PRE-POL-03';
    if (/parliament|executive|president|governor|prime minister|supreme court|high court|judiciary|legislature/i.test(hay)) return 'PRE-POL-02';
    return 'PRE-POL-01';
  }

  // Indian Economy
  if (s === 'Indian Economy' || /economy|gst|rbi|monetary|banking|inflation|budget|fiscal|capital market|external sector|balance of payment|unemployment|poverty|national income|five-year plan/i.test(title + ' ' + unit)) {
    if (/mains|sajal|laws - gs 3|ws - economy|growth model|infrastructure/i.test(hay)) return 'GS3-ECO-01';
    if (/poverty|inequality|unemployment|inclusion|five-year/i.test(hay)) return 'PRE-ECO-03';
    if (/fiscal|budget|gst|taxation|capital market|external sector|balance of payment|wto|annual financial/i.test(hay)) return 'PRE-ECO-02';
    return 'PRE-ECO-01';
  }

  // MMP Plus GS 1
  if (s === 'MMP Plus - GS 1') {
    if (/communalism|regionalism|secularism|globalization/i.test(hay)) return 'GS1-SOC-02';
    return 'GS1-SOC-01';
  }

  // MMP Plus GS 2
  if (s === 'MMP Plus - GS 2') {
    if (unit === 'International Relations' || /\b(ir|foreign policy|bilateral|un|indo-pacific|quad|neighbourhood)\b/i.test(hay)) return 'GS2-IR-01';
    if (unit === 'Social Justice' || /welfare|health|education|shg|ngo|vulnerable|poverty/i.test(hay)) return 'GS2-SOC-01';
    if (unit === 'Governance' || /governance|regulatory|rti|e-gov|citizen|civil service/i.test(hay)) return 'GS2-GOV-01';
    if (/federal|inter-state|panchayat|finance commission/i.test(hay)) return 'GS2-POL-02';
    if (/parliament|judiciary|election|rpa|executive/i.test(hay)) return 'GS2-POL-03';
    return 'GS2-POL-01';
  }

  // MMP Plus GS 3 / Write Smart GS 3 / LAWS GS 3 / FLT GS 3
  if (s === 'MMP Plus - GS 3' || s === 'Write Smart - GS 3' || s === 'LAWS - GS 3' || /gs-?3/i.test(title)) {
    if (/internal security|extremis|naxal|cyber|border|money laundering|pmla|insurgency|terrorism/i.test(hay)) return 'GS3-SEC-01';
    if (/agriculture|cropping|irrigation|msp|pds|food processing|land reform/i.test(hay)) return 'GS3-AGR-01';
    if (/disaster|ndma|environment|climate|eia|biodiversity|pollution/i.test(hay)) return 'GS3-ENV-01';
    if (/science|tech|space|biotech|quantum|ai\b|defence|indigeni/i.test(hay)) return 'GS3-SCI-01';
    return 'GS3-ECO-01';
  }

  // GS 4 Ethics
  if (s === 'MMP Plus GS - 4' || /ethics/i.test(title)) {
    if (/case stud/i.test(hay)) return 'GS4-CS-01';
    if (/thinker|probity|public service|governance|values/i.test(hay)) return 'GS4-TH-02';
    return 'GS4-TH-01';
  }

  // Essay
  if (s === 'MMP Plus - Essay' || /essay/i.test(title)) {
    if (/philosoph|abstract/i.test(hay)) return 'ESSAY-01';
    return 'ESSAY-02';
  }

  // Geography Free Resources
  if (s === 'Geography Free Resources' || /geography|mapping|state mapping|minerals|soil|forest|cds/i.test(hay)) {
    if (/mapping|soil|minerals|forest|india|river|pass|national park|state/i.test(hay)) return 'PRE-GEO-02';
    return 'PRE-GEO-01';
  }

  // Environment Acts / Wildlife / Ramsar in General Free Resources
  if (/wildlife|biological diversity|forest rights|ramsar/i.test(hay)) return 'PRE-ENV-02';
  if (/reading comprehension|csat/i.test(hay)) return 'CSAT-RC-01';
  if (/world history|industrial revolution/i.test(hay)) return 'GS1-HIS-02';
  if (/mains practice test|practice test - gs 2/i.test(hay)) return 'GS2-POL-03';
  if (/mains practice test|practice test - essay/i.test(hay)) return 'ESSAY-01';

  return 'GS2-GOV-01'; // fallback for orientation/strategy instead of polluting PRE-CUR-01 indiscriminately
}

function enrichItemTopic(item, textSnippet = '') {
  const mtId = classifyTopic(item.name || item.title, item.subject, item.unit, item.kind, textSnippet);
  const mt = MT_BY_ID.get(mtId);
  return {
    microTopicId: mtId,
    microTopicTitle: mt ? mt.title : item.microTopicTitle || mtId,
    canonicalSubject: mt ? mt.subject : item.canonicalSubject || item.subject,
    paper: mt ? mt.paper : item.paper || 'General',
  };
}

// Finalize downloaded/analyzed Sarrthi resources
const sarrthiResources = [];
for (const r of validResources) {
  const ext = textByKey.get(r.key) || { pageCount: 0, sizeBytes: fs.statSync(r.destPath).size, text: '' };
  const insights = buildInsights(r, ext.text);
  const meta = enrichItemTopic(r, ext.text);
  const id = `SAR-RES-${slugify(r.subject).slice(0, 8).toUpperCase()}-${String(sarrthiResources.length + 1).padStart(3, '0')}`;
  sarrthiResources.push({
    id,
    title: r.title,
    subject: r.subject,
    unit: r.unit,
    kind: r.kind,
    date: r.date,
    lectureHint: r.lectureHint,
    portalUrl: r.portalUrl,
    offlineUrl: r.offlineUrl,
    destPath: r.destPath,
    pageCount: ext.pageCount || 1,
    sizeBytes: ext.sizeBytes,
    sizeMB: Number((ext.sizeBytes / (1024 * 1024)).toFixed(2)),
    ...meta,
    coreSummary: insights.coreSummary,
    keyConcepts: insights.keyConcepts,
    prelimsFacts: insights.prelimsFacts,
    mainsApplications: insights.mainsApplications,
    excerpt: insights.excerpt,
    fullText: insights.fullText,
  });
}

// ============================================================================
// 5. Rebuild src/data/sarrthi.json: Clean Sort + Missing Lectures + Class Notes Attachment
// ============================================================================
function extractLecNum(name) {
  const m = String(name || '').match(/(?:Lecture|Class|Part|Session|Assignment)\s*[-–:\s]*#?\s*(\d+)/i);
  if (m) return parseInt(m[1], 10);
  const m2 = String(name || '').match(/\b(\d{1,3})\b/);
  return m2 ? parseInt(m2[1], 10) : 9999;
}

function parseMonthDay(dateStr) {
  const months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const m = String(dateStr || '').match(/(\d{1,2})\s+([a-z]{3})/i);
  if (!m) return 9999;
  const mon = months[m[2].toLowerCase()] || 1;
  // Course runs May -> Dec 2026
  return mon * 100 + parseInt(m[1], 10);
}

// Keep existing non-PDF items cleanly and deduplicate double-space duplicate lectures
const seenLecKeys = new Set();
let items = existingSarrthi.items.filter(x => {
  if (!(x.kind === 'Lecture' || x.kind === 'CA Lecture' || x.kind.includes('Objective Test') || x.kind.includes('Quiz'))) {
    return false;
  }
  const cleanName = String(x.name || '').replace(/\s+/g, ' ').trim();
  x.name = cleanName;
  const k = `${x.subject}::${x.kind}::${cleanName.toLowerCase()}`;
  if (seenLecKeys.has(k)) return false;
  seenLecKeys.add(k);
  return true;
});

// Ensure Modern History Lectures 1..31 exist completely (add L30/L31 if missing)
const existingHistLecs = new Set(items.filter(x => x.subject === 'Modern Indian History' && x.kind === 'Lecture').map(x => extractLecNum(x.name)));
const step217 = readStep('step_217.json');
if (step217?.value?.listText) {
  const lines = step217.value.listText.split('\n').map(s => s.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === 'Lecture' && i + 3 < lines.length) {
      const d = lines[i + 1];
      const name = lines[i + 2].replace(/^Topic\s*:\s*|^\s*:\s*/i, '').trim();
      const dur = lines[i + 3];
      const num = extractLecNum(name);
      if (!existingHistLecs.has(num)) {
        existingHistLecs.add(num);
        items.push({
          batch: 'Live GS Foundation Course for UPSC 2027 - Batch 7',
          subject: 'Modern Indian History',
          unit: 'Lectures & Notes',
          kind: 'Lecture',
          date: d,
          name,
          duration: dur,
          status: 'Pending',
          attachments: true,
          url: 'https://sarrthiias.com/study-v2/batches/6a1b0b370e2e0f6c257c2507/subjects/modern-indian-history-103085/subject-topics',
        });
      }
    }
  }
}

// Ensure MMP GS-4 Ethics Lectures 1..5 exist completely (add L4/L5 if missing)
const existingEthLecs = new Set(items.filter(x => x.subject === 'MMP Plus GS - 4' && x.kind === 'Lecture').map(x => extractLecNum(x.name)));
const step311 = readStep('step_311.json');
if (step311?.value?.allText) {
  const rx = /Lecture\s+(\d{1,2}\s+[A-Za-z]{3}\s+2026)\s+(Ethics\s*-\s*Lectures\s*-\s*(\d+)\s*-[^\n]+?)\s+(\d+h\s*\d+m)/g;
  let m;
  while ((m = rx.exec(step311.value.allText)) !== null) {
    const num = parseInt(m[3], 10);
    if (!existingEthLecs.has(num)) {
      existingEthLecs.add(num);
      items.push({
        batch: 'Live GS Foundation Course for UPSC 2027 - Batch 7',
        subject: 'MMP Plus GS - 4',
        unit: 'Ethics - Lectures & Notes',
        kind: 'Lecture',
        date: m[1],
        name: m[2].trim(),
        duration: m[4],
        status: 'Pending',
        attachments: true,
        url: 'https://sarrthiias.com/study-v2/batches/6a1b0b370e2e0f6c257c2507/subjects/mmp-plus-gs-4/subject-topics',
      });
    }
  }
}

// Helper to match each Lecture to its exact Class Notes / Handouts / Annotations, Assignments/Tests, and Reference Chapters
const resBySubj = new Map();
for (const r of sarrthiResources) {
  if (!resBySubj.has(r.subject)) resBySubj.set(r.subject, []);
  resBySubj.get(r.subject).push(r);
}

const refChByMt = new Map();
for (const ch of refBooks.chapters) {
  for (const mt of (ch.microTopicIds || [ch.primaryMicroTopicId])) {
    if (!mt) continue;
    if (!refChByMt.has(mt)) refChByMt.set(mt, []);
    refChByMt.get(mt).push(ch);
  }
}

// Re-classify ALL items & attach Class Notes / Handouts / Tests / Ref Chapters
for (const it of items) {
  const fixedMeta = enrichItemTopic(it);
  Object.assign(it, fixedMeta);

  if (it.kind === 'Lecture') {
    const lecNum = extractLecNum(it.name);
    const subjRes = resBySubj.get(it.subject) || [];
    const attachedNotes = [];
    const matchingTests = [];

    if (it.subject === 'Indian Economy') {
      // Exact Class-N Handout match! (Classes 1..54 + Class 56)
      const exactHandout = subjRes.find(r => r.unit === 'Class Handouts' || r.unit === 'Lectures & Notes'
        ? new RegExp(`Class\\s*-?\\s*${lecNum}\\b`, 'i').test(r.title)
        : false);
      if (exactHandout) attachedNotes.push(exactHandout);
      // Plus thematic Lecture Notes / Foundation Notes matching same micro-topic!
      const thematicNotes = subjRes.filter(r =>
        (r.unit === 'Lectures Notes' || r.unit === 'Foundation Notes 2027') &&
        r.microTopicId === it.microTopicId &&
        !attachedNotes.includes(r)
      ).slice(0, 3);
      attachedNotes.push(...thematicNotes);
      // Assign corresponding Assignment (approx 1 assignment per 5-6 lectures) + Economy PYQs
      const assignIdx = Math.min(10, Math.max(1, Math.ceil(lecNum / 5.6)));
      matchingTests.push(...subjRes.filter(r =>
        r.unit === 'Assignments' && new RegExp(`Assignment\\s*-?\\s*${assignIdx}\\b`, 'i').test(r.title)
      ));
      matchingTests.push(...subjRes.filter(r => r.unit === 'Economy PYQ').slice(0, 2));
    } else if (it.subject === 'Modern Indian History') {
      // Exact Lec-N Class Handout match (Lec 1..31!)
      const exactHandout = subjRes.find(r =>
        new RegExp(`(?:Lec|Lecture)\\s*-?\\s*${lecNum}\\b`, 'i').test(r.title)
      );
      if (exactHandout) attachedNotes.push(exactHandout);
      // Match thematic PYQ PDFs & Lecture Notes by keywords or chapter range
      const chStart = Math.max(1, Math.round((lecNum - 1) * 1.5) + 1);
      const chMatch = subjRes.filter(r => {
        if (r.unit === 'English PYQ' || r.unit === 'English Lectures Notes') {
          const cm = r.title.match(/CH\s*-?\s*(\d+)/i);
          if (cm) {
            const cn = parseInt(cm[1], 10);
            return cn >= chStart && cn <= chStart + 2;
          }
        }
        return false;
      });
      attachedNotes.push(...chMatch.filter(r => r.unit === 'English Lectures Notes'));
      matchingTests.push(...chMatch.filter(r => r.unit === 'English PYQ'));
      const assignIdx = Math.min(5, Math.max(1, Math.ceil(lecNum / 6.2)));
      matchingTests.push(...subjRes.filter(r =>
        r.unit === 'Assignments' && new RegExp(`Assignment\\s*-?\\s*${assignIdx}\\b`, 'i').test(r.title)
      ));
    } else if (it.subject === 'Indian Polity') {
      if (it.unit !== 'Lectures') {
        // Specific Topic folder: Election Commission, RPA, Citizen's Charter, Lokpal, Corruption, RTI
        const folderMatch = subjRes.filter(r => r.unit.toLowerCase() === it.unit.toLowerCase() || it.unit.toLowerCase().includes(r.unit.toLowerCase().slice(0, 6)));
        attachedNotes.push(...folderMatch);
      } else {
        // Chronological alignment across the 35 English Notes Class Notes + Merged PDFs across Lectures 1..44
        const engNotes = subjRes.filter(r => r.unit === 'English Notes');
        const noteIdx = Math.min(engNotes.length - 1, Math.max(0, Math.floor(((lecNum - 1) / 44) * engNotes.length)));
        if (engNotes[noteIdx]) attachedNotes.push(engNotes[noteIdx]);
        // Plus add keyword/topic matches if different
        const kw = it.microTopicId;
        const extraEng = engNotes.filter(n => n.microTopicId === kw && n !== engNotes[noteIdx]).slice(0, 2);
        attachedNotes.push(...extraEng);
        // Re-enrich Polity lecture microTopicId from its matched Class Notes when generic "Polity Foundation - Lecture - X"!
        if (engNotes[noteIdx]) {
          it.microTopicId = engNotes[noteIdx].microTopicId;
          it.microTopicTitle = engNotes[noteIdx].microTopicTitle;
          it.canonicalSubject = engNotes[noteIdx].canonicalSubject;
          it.paper = engNotes[noteIdx].paper;
        }
        // Attach Merged PDF
        const merged = subjRes.find(r => r.unit === 'Merge PDF');
        if (merged) attachedNotes.push(merged);
      }
      const assignIdx = Math.min(7, Math.max(1, Math.ceil((lecNum <= 44 ? lecNum : 44) / 6.5)));
      matchingTests.push(...subjRes.filter(r =>
        r.unit === 'Assignments' && new RegExp(`Assignment\\s*-?\\s*${assignIdx}\\b`, 'i').test(r.title)
      ));
    } else {
      // MMP GS 1/2/3/4/Essay, Write Smart GS 3, LAWS GS 3, Sajal Sir, Mentorship
      const unitMatches = subjRes.filter(r => r.unit.toLowerCase() === String(it.unit || '').toLowerCase() || r.microTopicId === it.microTopicId);
      // Match by title token similarity
      const titleTokens = String(it.name || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && !/lecture|with|sarrthi|foundation|mmp|class|notes|session/i.test(w));
      const scored = subjRes.map(r => {
        let sc = (r.unit.toLowerCase() === String(it.unit || '').toLowerCase() ? 3 : 0) + (r.microTopicId === it.microTopicId ? 2 : 0);
        const rt = r.title.toLowerCase();
        for (const t of titleTokens) if (rt.includes(t)) sc += 3;
        return { r, sc };
      }).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc);
      attachedNotes.push(...scored.slice(0, 3).map(x => x.r));

      // Attach Mains Practice Test / FLT for MMP GS2/GS3/Essay/LAWS/WriteSmart
      if (/GS 2|GS2/i.test(it.subject)) {
        matchingTests.push(...(resBySubj.get('Mains Practice Test') || []).filter(r => /GS 2/i.test(r.title)).slice(0, 3));
      } else if (/GS 3|GS3/i.test(it.subject)) {
        matchingTests.push(...(resBySubj.get('Mains Practice Test') || []).filter(r => /GS 3/i.test(r.title)).slice(0, 3));
        matchingTests.push(...(resBySubj.get('Full Length Tests') || []).slice(0, 2));
      } else if (/Essay/i.test(it.subject)) {
        matchingTests.push(...(resBySubj.get('Mains Practice Test') || []).filter(r => /Essay/i.test(r.title)).slice(0, 3));
      }
    }

    it.classNotes = attachedNotes.map(n => ({
      id: n.id,
      title: n.title,
      unit: n.unit,
      kind: n.kind,
      offlineUrl: n.offlineUrl,
      portalUrl: n.portalUrl,
      pageCount: n.pageCount,
      sizeMB: n.sizeMB,
      coreSummary: n.coreSummary,
    }));
    it.matchingTests = matchingTests.map(t => ({
      id: t.id,
      title: t.title,
      kind: t.kind,
      offlineUrl: t.offlineUrl,
      portalUrl: t.portalUrl,
    }));
    it.attachments = it.classNotes.length > 0 || it.matchingTests.length > 0;
    if (it.classNotes[0]) it.offlinePdf = it.classNotes[0].offlineUrl;

    // Also attach matching Split Reference Book Chapters (Udaan + Laxmikanth/Shankar/Vivek + NCERT)
    const mtRefs = refChByMt.get(it.microTopicId) || [];
    // Prioritize Udaan + Standard Books first, then NCERT, capping at 6 balanced chapters
    const prioSort = [...mtRefs].sort((a, b) => {
      const score = (c) => {
        if (c.bookCategory === 'PW Udaan Quick Revision') return 1;
        if (c.bookCategory === 'Standard Reference Book') return 2;
        return 3;
      };
      return score(a) - score(b);
    });
    it.matchingRefChapterIds = prioSort.slice(0, 6).map(c => c.id);
  }
}

// Transitive, chronological & numerical sorting within every subject + kind!
const kindRank = (k) => {
  if (k === 'Lecture') return 0;
  if (k === 'CA Lecture') return 1;
  if (String(k).includes('Objective Test')) return 2;
  if (String(k).includes('Quiz')) return 3;
  return 4;
};

items.sort((a, b) => {
  if (a.subject !== b.subject) return a.subject.localeCompare(b.subject);
  const ka = kindRank(a.kind);
  const kb = kindRank(b.kind);
  if (ka !== kb) return ka - kb;
  if (ka === 0) {
    if (a.subject === 'Indian Polity') {
      const aIsFound = a.unit === 'Lectures' ? 0 : 1;
      const bIsFound = b.unit === 'Lectures' ? 0 : 1;
      if (aIsFound !== bIsFound) return aIsFound - bIsFound;
      if (aIsFound === 1 && a.unit !== b.unit) return String(a.unit || '').localeCompare(String(b.unit || ''));
    }
    const na = extractLecNum(a.name);
    const nb = extractLecNum(b.name);
    if (na !== nb) return na - nb;
    const da = parseMonthDay(a.date);
    const db = parseMonthDay(b.date);
    if (da !== db) return da - db;
  }
  return a.name.localeCompare(b.name);
});

// Add sequenceOrder
const subjSeq = {};
for (const it of items) {
  if (it.kind === 'Lecture') {
    subjSeq[it.subject] = (subjSeq[it.subject] || 0) + 1;
    it.sequenceOrder = subjSeq[it.subject];
  }
}

// Append all downloaded & analyzed Sarrthi resource PDF items cleanly into sarrthi.json.items
for (const r of sarrthiResources) {
  items.push({
    id: r.id,
    batch: 'Live GS Foundation Course for UPSC 2027 - Batch 7',
    subject: r.subject,
    unit: r.unit,
    kind: r.kind,
    date: r.date || '2026',
    name: r.title,
    duration: `${r.pageCount} pp · ${r.sizeMB} MB`,
    status: 'Downloaded',
    attachments: true,
    url: r.portalUrl || r.offlineUrl,
    offlinePdf: r.offlineUrl,
    portalUrl: r.portalUrl,
    pageCount: r.pageCount,
    sizeMB: r.sizeMB,
    paper: r.paper,
    canonicalSubject: r.canonicalSubject,
    microTopicId: r.microTopicId,
    microTopicTitle: r.microTopicTitle,
    coreSummary: r.coreSummary,
    keyConcepts: r.keyConcepts,
    prelimsFacts: r.prelimsFacts,
    mainsApplications: r.mainsApplications,
    excerpt: r.excerpt,
  });
}

const outSarrthi = {
  ...existingSarrthi,
  lastSyncedAt: new Date().toISOString(),
  downloadedResourceCount: sarrthiResources.length,
  items,
};
fs.writeFileSync(path.join(ROOT, 'src/data/sarrthi.json'), JSON.stringify(outSarrthi, null, 2));
console.log(`Saved src/data/sarrthi.json (${items.length} total items, ${sarrthiResources.length} downloaded & analyzed Sarrthi PDFs).`);

// ============================================================================
// 6. Enrich src/data/topic_discussions.json & src/data/syllabus.json
// ============================================================================
const resByMt = new Map();
for (const r of sarrthiResources) {
  if (!resByMt.has(r.microTopicId)) resByMt.set(r.microTopicId, []);
  resByMt.get(r.microTopicId).push(r);
}

for (const topic of (topicDiscussions.topics || [])) {
  const mtId = topic.id;
  const mtRes = resByMt.get(mtId) || [];
  // Keep useful lightweight fields for frontend TopicDiscussionHub + StudyDesk + SourceInsightModal
  topic.sarrthiResources = mtRes.map(r => ({
    id: r.id,
    title: r.title,
    subject: r.subject,
    unit: r.unit,
    kind: r.kind,
    offlineUrl: r.offlineUrl,
    portalUrl: r.portalUrl,
    pageCount: r.pageCount,
    sizeMB: r.sizeMB,
    coreSummary: r.coreSummary,
    keyConcepts: r.keyConcepts,
    prelimsFacts: r.prelimsFacts,
    mainsApplications: r.mainsApplications,
    excerpt: r.excerpt,
  }));

  // Update sarrthiUnits to have real offlinePdf + portalUrl + insights
  topic.sarrthiUnits = (topic.sarrthiUnits || []).map(u => {
    const matched = sarrthiResources.find(r =>
      r.subject === u.subject && (
        r.title.toLowerCase().includes(u.name.toLowerCase().slice(0, 18)) ||
        u.name.toLowerCase().includes(r.title.toLowerCase().slice(0, 18)) ||
        (u.lectureHint && r.lectureHint === u.lectureHint)
      )
    ) || mtRes.find(r => r.subject === u.subject) || null;
    if (!matched) return u;
    return {
      ...u,
      attachments: true,
      offlinePdf: matched.offlineUrl,
      pdfUrl: matched.portalUrl,
      resourceId: matched.id,
      coreSummary: matched.coreSummary,
    };
  });

  // Also add matching lecture units with classNotes for this micro-topic
  topic.alignedLectures = items.filter(x => x.kind === 'Lecture' && x.microTopicId === mtId).slice(0, 12).map(l => ({
    name: l.name,
    subject: l.subject,
    unit: l.unit,
    duration: l.duration,
    date: l.date,
    sequenceOrder: l.sequenceOrder,
    url: l.url,
    classNotes: l.classNotes || [],
    matchingTests: l.matchingTests || [],
    matchingRefChapterIds: l.matchingRefChapterIds || [],
  }));
}

topicDiscussions.lastSyncedAt = new Date().toISOString();
topicDiscussions.totalSarrthiResources = sarrthiResources.length;
fs.writeFileSync(path.join(ROOT, 'src/data/topic_discussions.json'), JSON.stringify(topicDiscussions, null, 2));

for (const mt of syllabus.microTopics) {
  const mtRes = resByMt.get(mt.id) || [];
  mt.linkedSarrthiCount = mtRes.length + items.filter(x => x.kind === 'Lecture' && x.microTopicId === mt.id).length;
}
fs.writeFileSync(path.join(ROOT, 'src/data/syllabus.json'), JSON.stringify(syllabus, null, 2));
console.log('Enriched topic_discussions.json & syllabus.json.');

// ============================================================================
// 7. Write sarrthi_resources into SQLite db/upsc_chakra.db
// ============================================================================
const sqlEsc = (v) => `'${String(v ?? '').replace(/'/g, "''")}'`;
let sqlLines = ['BEGIN TRANSACTION;', 'DELETE FROM sarrthi_resources;'];
for (const r of sarrthiResources) {
  const insightsPayload = {
    coreSummary: r.coreSummary,
    keyConcepts: r.keyConcepts,
    prelimsFacts: r.prelimsFacts,
    mainsApplications: r.mainsApplications,
    excerpt: r.excerpt,
    pageCount: r.pageCount,
    sizeBytes: r.sizeBytes,
    sizeMB: r.sizeMB,
    paper: r.paper,
    canonicalSubject: r.canonicalSubject,
    fullText: r.fullText,
  };
  sqlLines.push(
    `INSERT OR REPLACE INTO sarrthi_resources (id, batch, subject, unit_folder, lecture_title, title, kind, date_str, duration, pdf_url, offline_url, micro_topic_id, insights_json, test_meta_json, page_url) VALUES (${[
      sqlEsc(r.id),
      sqlEsc('Live GS Foundation Course for UPSC 2027 - Batch 7'),
      sqlEsc(r.subject),
      sqlEsc(r.unit),
      sqlEsc(r.lectureHint || ''),
      sqlEsc(r.title),
      sqlEsc(r.kind),
      sqlEsc(r.date || '2026'),
      sqlEsc(`${r.pageCount} pp · ${r.sizeMB} MB`),
      sqlEsc(r.portalUrl || ''),
      sqlEsc(r.offlineUrl),
      sqlEsc(r.microTopicId),
      sqlEsc(JSON.stringify(insightsPayload)),
      sqlEsc(JSON.stringify({ paper: r.paper, canonicalSubject: r.canonicalSubject })),
      sqlEsc(r.portalUrl || '')
    ].join(',')});`
  );
  // Also insert into offline_artifacts
  sqlLines.push(
    `INSERT OR REPLACE INTO offline_artifacts (url, category, filename, title, paper, year, topper, size_mb, source) VALUES (${[
      sqlEsc(r.offlineUrl),
      sqlEsc('sarrthi'),
      sqlEsc(path.basename(r.destPath)),
      sqlEsc(r.title),
      sqlEsc(r.paper || 'General'),
      sqlEsc('2026-2027'),
      sqlEsc(r.subject),
      r.sizeMB || 0,
      sqlEsc('Sarrthi IAS Portal')
    ].join(',')});`
  );
}
sqlLines.push(`INSERT INTO sync_logs (job_type, status, records_processed, details, ran_at) VALUES ('sarrthi_ingest', 'ok', ${sarrthiResources.length}, ${sqlEsc(`Ingested ${sarrthiResources.length} Sarrthi PDFs with insights & lecture alignment`)}, ${sqlEsc(new Date().toISOString())});`);
sqlLines.push('COMMIT;');
fs.writeFileSync('/tmp/sarrthi_db_insert.sql', sqlLines.join('\n'));
execSync(`sqlite3 "${DB_PATH}" < /tmp/sarrthi_db_insert.sql`, { stdio: 'inherit' });
console.log(`Updated SQLite sarrthi_resources (${sarrthiResources.length} rows).`);

// ============================================================================
// 8. Rebuild src/data/offline_library.json recursively
// ============================================================================
const OFFLINE_ROOT = path.join(ROOT, 'offline-library');
const CATS = ['toppers', 'upsc-papers', 'ncert', 'history-optional', 'ie-digital-plus', 'sarrthi', 'reference'];
const offRes = { updatedAt: new Date().toISOString(), counts: {}, items: [] };

function walkOffline(cat, dirPath, relPrefix = '') {
  if (!fs.existsSync(dirPath)) return;
  for (const ent of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue;
    const full = path.join(dirPath, ent.name);
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      walkOffline(cat, full, rel);
    } else if (ent.isFile()) {
      const stat = fs.statSync(full);
      if (stat.size < 200) continue;
      offRes.counts[cat] = (offRes.counts[cat] || 0) + 1;
      offRes.items.push({
        category: cat,
        filename: ent.name,
        relativePath: rel,
        sizeMB: Number((stat.size / (1024 * 1024)).toFixed(2)),
        url: `/offline-library/${cat}/${rel}`,
      });
    }
  }
}

for (const c of CATS) {
  offRes.counts[c] = 0;
  walkOffline(c, path.join(OFFLINE_ROOT, c));
}
offRes.totalFiles = offRes.items.length;
fs.writeFileSync(path.join(ROOT, 'src/data/offline_library.json'), JSON.stringify(offRes, null, 2));
console.log('Updated offline_library.json:', offRes.counts, 'total:', offRes.totalFiles);
