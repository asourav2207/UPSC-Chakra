#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import {
  buildModuleCatalog,
  generateCustomRoadmap,
  DEFAULT_PLANNER_CONFIG,
} from '../src/utils/modulePlanner.js';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

const sarrthi = readJson('src/data/sarrthi.json');
const refBooks = readJson('src/data/reference_books.json');
const syllabus = readJson('src/data/syllabus.json');
const topicDiscussions = readJson('src/data/topic_discussions.json');
const vivekMcqs = readJson('src/data/vivek_singh_mcqs.json');

const catalog = buildModuleCatalog(sarrthi, refBooks, syllabus);
const generated = generateCustomRoadmap(
  DEFAULT_PLANNER_CONFIG,
  catalog,
  syllabus,
  topicDiscussions,
  vivekMcqs
);

// Keep lightweight slots for static JSON while preserving full aligned classNotes, refChapters & matchingTests metadata
const compactDays = generated.days.map((d) => ({
  ...d,
  slots: d.slots.map((s) => ({
    ...s,
    refChapters: (s.refChapters || []).map((c) => ({
      id: c.id,
      bookTitle: c.bookTitle,
      bookCategory: c.bookCategory,
      chNum: c.chNum,
      title: c.title,
      offlineUrl: c.offlineUrl,
      portalUrl: c.portalUrl || '',
      remoteUrl: c.remoteUrl || '',
      pageCount: c.pageCount,
      sizeMB: c.sizeMB,
      primaryMicroTopicId: c.primaryMicroTopicId,
      coreSummary: c.coreSummary,
      keyConcepts: c.keyConcepts,
      prelimsFacts: c.prelimsFacts,
      mainsApplications: c.mainsApplications,
      excerpt: c.excerpt,
      paper: c.paper,
      subject: c.subject,
    })),
  })),
}));

const out = {
  ...generated,
  generatedAt: new Date().toISOString(),
  note: 'Topper Strategy Dual-Module Roadmap (<= 2 concurrent modules, 100% lecture-aligned Sarrthi Class Notes, Handouts, Split Reference Chapters & Tests)',
  days: compactDays,
};

fs.writeFileSync(path.join(ROOT, 'src/data/roadmap.json'), JSON.stringify(out, null, 2));
const previewOut = { ...out, days: out.days.slice(0, 5) };
fs.writeFileSync(path.join(ROOT, 'src/data/roadmap_preview.json'), JSON.stringify(previewOut));
const maxParallel = Math.max(...out.days.map((d) => d.parallelCount || d.activeModules?.length || 0));
console.log(`Rebuilt roadmap.json: ${out.totalDays} days, maxParallel=${maxParallel}, Day 1 modules=${out.days[0].activeModules.join(' + ')}`);
console.log('Day 1 slots:');
for (const s of out.days[0].slots) {
  console.log(` - ${s.timeRangeIST} | ${s.subject} | ${s.title} | notes=${s.classNotes?.length || 0} refs=${s.refChapters?.length || 0} tests=${s.matchingTests?.length || 0}`);
}
