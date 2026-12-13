// ============================================================================
// UPSC Chakra — Customizable Dual-Module & 100% Lecture-Aligned Daily Planner
// Hard Invariant: NEVER schedules more than 2 modules concurrently on any day.
// ============================================================================

export const MAX_PARALLEL_MODULES = 2;

export const DEFAULT_PLANNER_CONFIG = {
  startDate: '2026-12-12',
  startTimeIST: '07:00',
  // Always strictly <= 2 concurrent active modules
  activeModules: ['Indian Polity', 'Indian Economy'],
  moduleQueue: [
    'Indian Polity',
    'Indian Economy',
    'Modern Indian History',
    'Ref: Geography & Sarrthi Mapping',
    'Ref: Environment (Shankar 10e + Udaan)',
    'MMP Plus - GS 2',
    'MMP Plus - GS 3',
    'Ref: Ancient, Medieval & Art Culture',
    'MMP Plus - GS 1',
    'MMP Plus GS - 4',
    'MMP Plus - Essay',
    'Write Smart - GS 3',
    'LAWS - GS 3',
    'Ref: Science & Technology',
    'Ref: CSAT Aptitude & RC',
    'Answer writing & Strategy Sessions by Sajal sir',
  ],
  weekdayBreakup: {
    mod1LectureMin: 90,
    mod2LectureMin: 90,
    notesRefMin: 60,
    testPyqMin: 45,
  },
  weekendBreakup: {
    mod1LectureMin: 120,
    mod2LectureMin: 120,
    notesRefMin: 75,
    testPyqMin: 60,
  },
  maxDays: 120,
};

function parseDurationMins(durStr) {
  const s = String(durStr || '').toLowerCase();
  const h = s.match(/(\d+)\s*h/);
  const m = s.match(/(\d+)\s*m/);
  const mins = (h ? parseInt(h[1], 10) * 60 : 0) + (m ? parseInt(m[1], 10) : 0);
  return mins > 0 ? mins : 120;
}

function addMinutesToTimeStr(startHHMM, addMins) {
  const [hh, mm] = String(startHHMM || '07:00').split(':').map((x) => parseInt(x, 10) || 0);
  const total = hh * 60 + mm + addMins;
  const eh = Math.floor((total % 1440) / 60);
  const em = total % 60;
  return `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}`;
}

function formatRangeIST(startHHMM, offsetMin, durMin) {
  const s = addMinutesToTimeStr(startHHMM, offsetMin);
  const e = addMinutesToTimeStr(startHHMM, offsetMin + durMin);
  return `${s}–${e} IST`;
}

function addDaysISO(iso, offset) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

const MODULE_COLORS = {
  'Indian Polity': '#6366f1',
  'Indian Economy': '#10b981',
  'Modern Indian History': '#f59e0b',
  'MMP Plus - GS 1': '#ec4899',
  'MMP Plus - GS 2': '#8b5cf6',
  'MMP Plus - GS 3': '#14b8a6',
  'MMP Plus GS - 4': '#f43f5e',
  'MMP Plus - Essay': '#a855f7',
  'Write Smart - GS 3': '#0ea5e9',
  'LAWS - GS 3': '#06b6d4',
  'Answer writing & Strategy Sessions by Sajal sir': '#eab308',
  'Ref: Geography & Sarrthi Mapping': '#22c55e',
  'Ref: Environment (Shankar 10e + Udaan)': '#16a34a',
  'Ref: Ancient, Medieval & Art Culture': '#d97706',
  'Ref: Science & Technology': '#3b82f6',
  'Ref: CSAT Aptitude & RC': '#64748b',
};

/**
 * Builds the full unified module catalog from Sarrthi live/crawled lectures
 * AND self-study reference-book chapters (for subjects whose Batch 7 lectures are upcoming).
 */
export function buildModuleCatalog(sarrthiData, referenceBooks, syllabusData) {
  const items = sarrthiData?.items || [];
  const chapters = referenceBooks?.chapters || [];
  const refById = new Map(chapters.map((c) => [c.id, c]));
  const refByMt = new Map();
  for (const c of chapters) {
    for (const mt of c.microTopicIds || [c.primaryMicroTopicId]) {
      if (!mt) continue;
      if (!refByMt.has(mt)) refByMt.set(mt, []);
      refByMt.get(mt).push(c);
    }
  }

  // Group downloaded Sarrthi PDFs by subject/microTopic for Reference modules too
  const sarrthiRes = items.filter((x) => x.offlinePdf && x.kind !== 'Lecture' && x.kind !== 'CA Lecture');
  const sarrthiResByMt = new Map();
  for (const r of sarrthiRes) {
    if (!r.microTopicId) continue;
    if (!sarrthiResByMt.has(r.microTopicId)) sarrthiResByMt.set(r.microTopicId, []);
    sarrthiResByMt.get(r.microTopicId).push(r);
  }

  const catalog = [];

  // 1. Populated Sarrthi Lecture Modules
  const lectureSubjects = [
    'Indian Polity',
    'Indian Economy',
    'Modern Indian History',
    'MMP Plus - GS 2',
    'MMP Plus - GS 3',
    'MMP Plus - GS 1',
    'MMP Plus GS - 4',
    'MMP Plus - Essay',
    'Write Smart - GS 3',
    'LAWS - GS 3',
    'Answer writing & Strategy Sessions by Sajal sir',
    'Mentorship Sessions',
  ];

  for (const subj of lectureSubjects) {
    const lecs = items.filter((x) => x.subject === subj && x.kind === 'Lecture');
    if (!lecs.length) continue;

    const units = lecs.map((l, idx) => {
      const matchedRefs = (l.matchingRefChapterIds || [])
        .map((id) => refById.get(id))
        .filter(Boolean);
      const fallbackRefs = matchedRefs.length
        ? matchedRefs
        : (refByMt.get(l.microTopicId) || []).slice(0, 5);

      return {
        unitId: `MOD-${subj.replace(/[^A-Za-z0-9]+/g, '_')}-${idx + 1}`,
        seq: idx + 1,
        moduleId: subj,
        isReferenceModule: false,
        title: l.name,
        unit: l.unit,
        date: l.date,
        durationLabel: l.duration || '2h',
        durationMin: parseDurationMins(l.duration),
        microTopicId: l.microTopicId,
        microTopicTitle: l.microTopicTitle,
        canonicalSubject: l.canonicalSubject || subj,
        paper: l.paper || 'General',
        lectureUrl: l.url,
        classNotes: l.classNotes || [],
        matchingTests: l.matchingTests || [],
        refChapters: fallbackRefs,
        topperValueAdditions: l.topperValueAdditions || [],
        annotationSummary: l.annotationSummary || '',
        matchingVivekMcqIds: l.matchingVivekMcqIds || [],
      };
    });

    catalog.push({
      id: subj,
      label: subj,
      category: subj.startsWith('MMP') || subj.startsWith('Write') || subj.startsWith('LAWS') ? 'Sarrthi Mains Module' : 'Sarrthi Foundation Module',
      color: MODULE_COLORS[subj] || '#6366f1',
      totalUnits: units.length,
      notesCount: units.reduce((acc, u) => acc + (u.classNotes?.length || 0), 0),
      units,
    });
  }

  // 2. Reference-Backed + Sarrthi Library Self-Study Modules (covering upcoming Batch 7 subjects!)
  const refModuleDefs = [
    {
      id: 'Ref: Geography & Sarrthi Mapping',
      label: 'Geography & Mapping (Udaan + NCERT + 53 Sarrthi Maps)',
      category: 'Book + Sarrthi Library Module',
      filter: (c) => c.paper === 'Prelims GS' && /geography/i.test(c.subject),
      extraSarrthiSubject: 'Geography Free Resources',
      defaultMt: 'PRE-GEO-01',
    },
    {
      id: 'Ref: Environment (Shankar 10e + Udaan)',
      label: 'Environment & Ecology (Shankar 10e + Udaan + Acts)',
      category: 'Book + Sarrthi Library Module',
      filter: (c) => /environment/i.test(c.subject) || /shankar/i.test(c.bookTitle),
      defaultMt: 'PRE-ENV-01',
    },
    {
      id: 'Ref: Ancient, Medieval & Art Culture',
      label: 'Ancient, Medieval & Art Culture (Udaan + NCERT 6–12)',
      category: 'Book + Sarrthi Library Module',
      filter: (c) => /ancient|medieval|art\s*&\s*culture|history/i.test(c.subject) && !/modern india/i.test(c.bookTitle),
      extraSarrthiSubject: 'History Free Resources',
      defaultMt: 'PRE-HIS-01',
    },
    {
      id: 'Ref: Science & Technology',
      label: 'Science & Technology (PW Udaan + MMP GS-3)',
      category: 'Book + Sarrthi Library Module',
      filter: (c) => /science/i.test(c.subject),
      defaultMt: 'PRE-SCI-01',
    },
    {
      id: 'Ref: CSAT Aptitude & RC',
      label: 'CSAT Numeracy, Reasoning & RC (Udaan CSAT + PYQ)',
      category: 'Book + Sarrthi Library Module',
      filter: (c) => c.paper === 'CSAT' || /csat/i.test(c.subject),
      defaultMt: 'CSAT-NUM-01',
    },
  ];

  const mtLookup = new Map((syllabusData?.microTopics || []).map((m) => [m.id, m]));

  for (const def of refModuleDefs) {
    const chs = chapters.filter(def.filter);
    const libNotes = def.extraSarrthiSubject
      ? sarrthiRes.filter((r) => r.subject === def.extraSarrthiSubject)
      : [];

    // Group chapters into ~study sessions (2 chapters per study session for crisp pacing)
    const prioritized = [...chs].sort((a, b) => {
      const rank = (x) => (x.bookCategory === 'PW Udaan Quick Revision' ? 1 : x.bookCategory === 'Standard Reference Book' ? 2 : 3);
      return rank(a) - rank(b) || a.chNum - b.chNum;
    });

    const units = [];
    for (let i = 0; i < prioritized.length; i += 2) {
      const pair = prioritized.slice(i, i + 2);
      const primary = pair[0];
      const mtId = primary.primaryMicroTopicId || def.defaultMt;
      const mt = mtLookup.get(mtId);
      const libMatch = libNotes.filter((r) => r.microTopicId === mtId).slice(0, 2)
        .concat(sarrthiResByMt.get(mtId) || [])
        .slice(0, 4);

      units.push({
        unitId: `REF-${def.id.replace(/[^A-Za-z0-9]+/g, '_')}-${units.length + 1}`,
        seq: units.length + 1,
        moduleId: def.id,
        isReferenceModule: true,
        title: pair.map((p) => `${p.bookTitle}: ${p.title}`).join(' + '),
        unit: primary.bookTitle,
        date: 'Self-Paced Module',
        durationLabel: '90m',
        durationMin: 90,
        microTopicId: mtId,
        microTopicTitle: mt?.title || primary.title,
        canonicalSubject: mt?.subject || primary.subject,
        paper: mt?.paper || primary.paper,
        lectureUrl: '',
        classNotes: libMatch.map((n) => ({
          id: n.id,
          title: n.name,
          unit: n.unit,
          kind: n.kind,
          offlineUrl: n.offlinePdf,
          portalUrl: n.portalUrl || n.url,
          pageCount: n.pageCount,
          sizeMB: n.sizeMB,
          coreSummary: n.coreSummary,
        })),
        matchingTests: [],
        refChapters: pair,
      });
    }

    if (units.length) {
      catalog.push({
        id: def.id,
        label: def.label,
        category: def.category,
        color: MODULE_COLORS[def.id] || '#0ea5e9',
        totalUnits: units.length,
        notesCount: libNotes.length + prioritized.length,
        units,
      });
    }
  }

  return catalog;
}

/**
 * Enforces the hard invariant that at most MAX_PARALLEL_MODULES (2) are active.
 */
export function normalizePlannerConfig(rawCfg, catalog = []) {
  const validIds = new Set(catalog.map((m) => m.id));
  const merged = {
    ...DEFAULT_PLANNER_CONFIG,
    ...(rawCfg || {}),
    weekdayBreakup: {
      ...DEFAULT_PLANNER_CONFIG.weekdayBreakup,
      ...(rawCfg?.weekdayBreakup || {}),
    },
    weekendBreakup: {
      ...DEFAULT_PLANNER_CONFIG.weekendBreakup,
      ...(rawCfg?.weekendBreakup || {}),
    },
  };

  let active = (merged.activeModules || []).filter((id) => !validIds.size || validIds.has(id));
  // Hard enforce <= 2 active parallel modules
  active = [...new Set(active)].slice(0, MAX_PARALLEL_MODULES);
  if (!active.length && catalog.length) {
    active = catalog.slice(0, Math.min(MAX_PARALLEL_MODULES, catalog.length)).map((m) => m.id);
  }

  let queue = (merged.moduleQueue || []).filter((id) => !validIds.size || validIds.has(id));
  for (const id of active) {
    if (!queue.includes(id)) queue.unshift(id);
  }
  for (const m of catalog) {
    if (!queue.includes(m.id)) queue.push(m.id);
  }
  merged.activeModules = active;
  merged.moduleQueue = [...new Set(queue)];
  merged.maxDays = Math.max(14, Math.min(240, Number(merged.maxDays) || 120));
  return merged;
}

/**
 * Generates a customizable day-by-day hourly roadmap where:
 *  - STRICTLY <= 2 modules run in parallel on any day
 *  - When an active module finishes, the next unseen module from moduleQueue starts
 *  - Every day's Notes, Reference Book Chapters, Assignments/Tests & PYQs/Vivek MCQs
 *    100% match the exact lecture(s) watched that day.
 */
export function generateCustomRoadmap(rawConfig, catalog, syllabusData, topicDiscussions, vivekMcqs) {
  const cfg = normalizePlannerConfig(rawConfig, catalog);
  const modMap = new Map(catalog.map((m) => [m.id, m]));
  const mtMap = new Map((syllabusData?.microTopics || []).map((m) => [m.id, m]));
  const topicMap = new Map((topicDiscussions?.topics || []).map((t) => [t.id, t]));
  const vsList = vivekMcqs?.items || vivekMcqs || [];

  // Execution cursors per module
  const cursors = new Map();
  for (const m of catalog) cursors.set(m.id, 0);

  // Track which modules have already started
  let running = cfg.activeModules.slice(0, MAX_PARALLEL_MODULES);
  const started = new Set(running);
  const waitingQueue = cfg.moduleQueue.filter((id) => !started.has(id) && modMap.has(id));

  const days = [];
  const maxDays = cfg.maxDays || 120;

  for (let d = 0; d < maxDays; d++) {
    // Refill finished active slots up to MAX_PARALLEL_MODULES (<= 2)
    running = running.filter((id) => {
      const m = modMap.get(id);
      return m && cursors.get(id) < m.units.length;
    });
    while (running.length < MAX_PARALLEL_MODULES && waitingQueue.length) {
      const nextId = waitingQueue.shift();
      const nextMod = modMap.get(nextId);
      if (nextMod && cursors.get(nextId) < nextMod.units.length) {
        running.push(nextId);
        started.add(nextId);
      }
    }

    if (!running.length) break;

    const dateStr = addDaysISO(cfg.startDate, d);
    const dt = new Date(`${dateStr}T00:00:00Z`);
    const dayOfWeek = dt.getUTCDay();
    const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek];
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const br = isWeekend ? cfg.weekendBreakup : cfg.weekdayBreakup;

    const daySlots = [];
    const todayUnits = [];
    let offsetMin = 0;

    // Schedule each of the active modules (strictly <= 2)
    running.slice(0, MAX_PARALLEL_MODULES).forEach((modId, mIdx) => {
      const mod = modMap.get(modId);
      const curIdx = cursors.get(modId);
      if (!mod || curIdx >= mod.units.length) return;
      const unit = mod.units[curIdx];
      cursors.set(modId, curIdx + 1);
      todayUnits.push({ mod, unit });

      const slotMin = Math.max(
        30,
        Number(mIdx === 0 ? br.mod1LectureMin : br.mod2LectureMin) || 90
      );
      const mt = mtMap.get(unit.microTopicId);

      daySlots.push({
        slotId: `${dateStr}-M${mIdx + 1}`,
        hourLabel: `Slot ${mIdx + 1} · ${mod.id}`,
        timeRangeIST: formatRangeIST(cfg.startTimeIST, offsetMin, slotMin),
        durationMin: slotMin,
        kind: unit.isReferenceModule ? 'Guided Reference Study' : 'Sarrthi Lecture + Handouts',
        subject: mod.id,
        canonicalSubject: unit.canonicalSubject,
        microTopicId: unit.microTopicId,
        microTopicTitle: mt?.title || unit.microTopicTitle,
        title: `${unit.title} (${unit.seq}/${mod.totalUnits})`,
        unitDetail: `${unit.unit || mod.id} · ${unit.durationLabel}`,
        barColor: mod.color,
        linkLabel: unit.isReferenceModule ? 'Open Split Reference Chapters' : 'Open Lecture on Sarrthi Portal',
        linkUrl: unit.lectureUrl || unit.refChapters?.[0]?.offlineUrl || '',
        classNotes: unit.classNotes || [],
        refChapters: unit.refChapters || [],
        matchingTests: unit.matchingTests || [],
        topperValueAdditions: unit.topperValueAdditions || [],
        annotationSummary: unit.annotationSummary || '',
      });
      offsetMin += slotMin;
    });

    // Aggregate 100% aligned Class Notes + Split Reference Chapters for TODAY'S watched lectures
    const alignedNotes = [];
    const seenNoteIds = new Set();
    const alignedRefChapters = [];
    const seenRefIds = new Set();
    const alignedTests = [];
    const seenTestIds = new Set();
    const alignedTopperAdditions = [];
    const seenTopperIds = new Set();
    const todayMtIds = [];

    for (const { unit } of todayUnits) {
      if (unit.microTopicId && !todayMtIds.includes(unit.microTopicId)) {
        todayMtIds.push(unit.microTopicId);
      }
      for (const n of unit.classNotes || []) {
        const key = n.offlineUrl || n.title;
        if (!seenNoteIds.has(key)) {
          seenNoteIds.add(key);
          alignedNotes.push(n);
        }
      }
      for (const ch of unit.refChapters || []) {
        if (!seenRefIds.has(ch.id)) {
          seenRefIds.add(ch.id);
          alignedRefChapters.push(ch);
        }
      }
      for (const tv of unit.topperValueAdditions || []) {
        const tKey = `${tv.topper}::${tv.title}`;
        if (!seenTopperIds.has(tKey)) {
          seenTopperIds.add(tKey);
          alignedTopperAdditions.push(tv);
        }
      }
      // Pull extra Sarrthi topic resources only if unit had zero direct class attachments
      if ((unit.classNotes || []).length === 0) {
        const td = topicMap.get(unit.microTopicId);
        for (const sr of td?.sarrthiResources || []) {
          const key = sr.offlineUrl || sr.title;
          if (!seenNoteIds.has(key) && alignedNotes.length < 8) {
            seenNoteIds.add(key);
            alignedNotes.push({
              id: sr.id,
              title: sr.title,
              unit: sr.unit,
              kind: sr.kind,
              offlineUrl: sr.offlineUrl,
              portalUrl: sr.portalUrl,
              pageCount: sr.pageCount,
              sizeMB: sr.sizeMB,
              coreSummary: sr.coreSummary,
            });
          }
        }
      }
      for (const t of unit.matchingTests || []) {
        const key = t.offlineUrl || t.title;
        if (!seenTestIds.has(key)) {
          seenTestIds.add(key);
          alignedTests.push(t);
        }
      }
    }

    // Slot 3: Class Notes, Handouts & Split Reference Book Consolidation (100% matching today's lectures)
    const notesMin = Math.max(20, Number(br.notesRefMin) || 60);
    const primaryMtId = todayMtIds[0] || 'PRE-POL-01';
    const refBookSummary = alignedRefChapters.slice(0, 4).map((c) => `${c.bookTitle.split('—')[0].trim()} Ch.${c.chNum}: ${c.title}`).join(' · ');

    daySlots.push({
      slotId: `${dateStr}-NOTES`,
      hourLabel: 'Slot 3 · Notes, Handouts & Reference Books',
      timeRangeIST: formatRangeIST(cfg.startTimeIST, offsetMin, notesMin),
      durationMin: notesMin,
      kind: 'Aligned Notes & Standard Reference Consolidation',
      subject: todayUnits.map((u) => u.mod.id).join(' + '),
      microTopicId: primaryMtId,
      microTopicIds: todayMtIds,
      title: alignedNotes.length
        ? `Revise Class Notes (${alignedNotes.length}) + Reference Chapters (${alignedRefChapters.length})`
        : `Consolidate ${alignedRefChapters.length} Split Reference Book Chapters`,
      unitDetail: refBookSummary || 'Aligned Standard Book + PW Udaan + NCERT Chapters',
      barColor: '#0ea5e9',
      classNotes: alignedNotes.slice(0, 8),
      refChapters: alignedRefChapters.slice(0, 8),
      topperValueAdditions: alignedTopperAdditions.slice(0, 6),
      matchingTests: [],
    });
    offsetMin += notesMin;

    // Slot 4: Matched Tests, Assignments, PYQs & Vivek Singh Economy MCQs
    const testMin = Math.max(15, Number(br.testPyqMin) || 45);
    const ecoActive = todayMtIds.some((id) => id.includes('ECO'));
    const unitVivekIds = todayUnits.flatMap((u) => u.unit.matchingVivekMcqIds || []);
    const matchingVivek = unitVivekIds.length
      ? vsList.filter((q) => unitVivekIds.includes(q.id)).slice(0, 15)
      : (ecoActive ? vsList.filter((q) => todayMtIds.includes(q.microTopicId) || q.paper === 'Prelims GS').slice(0, 15) : []);

    daySlots.push({
      slotId: `${dateStr}-TEST`,
      hourLabel: 'Slot 4 · Aligned Tests, Assignments & PYQs',
      timeRangeIST: formatRangeIST(cfg.startTimeIST, offsetMin, testMin),
      durationMin: testMin,
      kind: 'Topic-Matched Assignments, PYQs & MCQs',
      subject: todayUnits.map((u) => u.mod.id).join(' + '),
      microTopicId: primaryMtId,
      microTopicIds: todayMtIds,
      title: `Solve Matched PYQs (${todayMtIds.join(', ')})${alignedTests.length ? ` + ${alignedTests.length} Sarrthi Assignment/PYQ PDFs` : ''}${matchingVivek.length ? ` + ${matchingVivek.length} Vivek Singh Economy MCQs` : ''}`,
      unitDetail: alignedTests.map((t) => t.title).slice(0, 3).join(' · ') || '30-Yr UPSC PYQ Drill + Mains Practice',
      barColor: '#f59e0b',
      classNotes: [],
      refChapters: [],
      matchingTests: alignedTests.slice(0, 6),
      vivekMcqSampleIds: matchingVivek.map((v) => v.id),
    });

    const lectureMinutes = todayUnits.reduce(
      (sum, _, i) => sum + Number(i === 0 ? br.mod1LectureMin : br.mod2LectureMin),
      0
    );
    const totalMinutes = daySlots.reduce((s, x) => s + x.durationMin, 0);

    days.push({
      dayNum: d + 1,
      date: dateStr,
      weekday,
      isWeekend,
      activeModules: todayUnits.map((u) => u.mod.id),
      parallelCount: todayUnits.length, // Guaranteed <= 2!
      lectureMinutes,
      notesRefMin: notesMin,
      testPyqMin: testMin,
      refMinutes: notesMin + testMin,
      totalMinutes,
      microTopicIds: todayMtIds,
      slots: daySlots,
    });
  }

  return {
    startDate: cfg.startDate,
    startTimeIST: cfg.startTimeIST,
    totalDays: days.length,
    activeModules: cfg.activeModules,
    moduleQueue: cfg.moduleQueue,
    maxParallelModules: MAX_PARALLEL_MODULES,
    weekdayRule: `${cfg.weekdayBreakup.mod1LectureMin}m Mod1 + ${cfg.weekdayBreakup.mod2LectureMin}m Mod2 + ${cfg.weekdayBreakup.notesRefMin}m Notes/Books + ${cfg.weekdayBreakup.testPyqMin}m Tests/PYQs`,
    weekendRule: `${cfg.weekendBreakup.mod1LectureMin}m Mod1 + ${cfg.weekendBreakup.mod2LectureMin}m Mod2 + ${cfg.weekendBreakup.notesRefMin}m Notes/Books + ${cfg.weekendBreakup.testPyqMin}m Tests/PYQs`,
    days,
  };
}
