export const STORAGE_KEY = 'upsc.chakra.v1';
export const PREV_KEY = 'saarthi.upsc.os.v2';
export const LEGACY_KEY = 'fieldnotes.upsc.v1';

export const todayIST = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());

export const shiftDate = (d, n) =>
  new Date(Date.parse(d + 'T12:00Z') + n * 86400000).toISOString().slice(0, 10);

export const daysBetween = (a, b) =>
  Math.round((Date.parse(b + 'T12:00Z') - Date.parse(a + 'T12:00Z')) / 86400000);

export const fmtDate = (d, opts = { month: 'short', day: 'numeric' }) => {
  if (!d) return '';
  return new Date(d + 'T12:00Z').toLocaleDateString('en-IN', opts);
};

export const minuteOfDay = (time = '08:00') => {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const clockTime = (n) =>
  `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

export const defaultState = {
  tasks: [],
  masteredMicroTopics: [],
  masteredOfficial: [],
  completedSarrthi: [],
  attempts: {},
  history: [],
  capacity: 240,
  cap: 3,
  target: '2027-05-24',
  time: '08:00',
  busy: {},
  meetings: {},
  roadmapDone: {},
  pillarDone: {},
  mainsDrafts: [],
  mcqSelections: {},
  caRead: {},
  histPillarDone: {},
  homeConfig: {
    aspirantName: 'Aspirant',
    serviceDream: 'IAS · CSE 2027',
    optionalSubject: 'History Optional',
    motto: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन — Focus on the process today, rank follows.',
    dailyGoalMin: 420,
    focusPresetMin: 50,
    quoteIdx: 0,
    visibleWidgets: {
      gitaSpark: true,
      focusTimer: true,
      cloudLibrary: true,
      roadmapBundle: true,
      guardrails: true,
    },
  },
  studyStreak: {
    count: 1,
    lastDate: '',
    focusMinutesToday: 0,
    focusDate: '',
  },
  plannerConfig: {
    startDate: '2026-12-12',
    startTimeIST: '07:00',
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
  },
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(PREV_KEY);
    if (raw) return { ...defaultState, ...JSON.parse(raw) };
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const leg = JSON.parse(legacyRaw);
      return {
        ...defaultState,
        tasks: leg.tasks || [],
        masteredOfficial: leg.mastered || [],
        attempts: leg.attempts || {},
        history: leg.history || [],
        capacity: leg.capacity || 240,
        cap: leg.cap ?? 3,
        target: leg.target || '2027-05-24',
        time: leg.time || '08:00',
        busy: leg.busy || {},
        meetings: leg.meetings || {},
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { ...defaultState };
}

export function isLate(t, refDate = todayIST()) {
  return !t.done && t.date < refDate;
}

export function isAtLimit(t, cap, refDate = todayIST()) {
  if (t.done) return false;
  return Boolean(t.conflict) || daysBetween(t.first || t.date, t.date) >= cap || t.due < refDate;
}

export function dayCapacity(state, d) {
  return state.busy?.[d] ?? state.capacity;
}

export function plannedMinutes(tasks, d) {
  return tasks.filter((t) => !t.done && t.date === d).reduce((s, t) => s + Number(t.min || 0), 0);
}

/**
 * Rebalance pending blocks from an affected day and any overdue backlog across upcoming days
 * without exceeding daily capacity, meeting windows, or the strict carry-over limit (cap days).
 */
export function rebalanceTasks(state, affectedDate, newMinutes, meetingRange) {
  const nextBusy = { ...(state.busy || {}), [affectedDate]: Number(newMinutes) };
  const nextMeetings = { ...(state.meetings || {}) };
  if (meetingRange) {
    nextMeetings[affectedDate] = meetingRange;
  }

  const today = todayIST();
  const start = affectedDate < today ? today : affectedDate;
  const tasks = state.tasks.map((t) => ({ ...t }));

  const moving = tasks
    .filter((t) => !t.done && (t.date === affectedDate || t.date < today))
    .sort(
      (a, b) =>
        a.due.localeCompare(b.due) ||
        (a.first || a.date).localeCompare(b.first || b.date) ||
        a.time.localeCompare(b.time)
    );
  const movingIds = new Set(moving.map((t) => t.id));

  const slots = new Map();
  const mins = new Map();
  const reserve = (t) => {
    const begin = minuteOfDay(t.time);
    if (!slots.has(t.date)) slots.set(t.date, []);
    slots.get(t.date).push([begin, begin + t.min]);
    mins.set(t.date, (mins.get(t.date) || 0) + t.min);
  };

  tasks.filter((t) => !movingIds.has(t.id) && !t.done).forEach(reserve);

  let conflicts = 0;
  let movedCount = 0;
  for (const t of moving) {
    const prevDate = t.date;
    const hardLimit = [
      t.due,
      shiftDate(t.first || t.date, state.cap),
      state.target || '9999-12-31',
    ].sort()[0];

    let placed = false;
    for (let d = start; d <= hardLimit; d = shiftDate(d, 1)) {
      const capD = nextBusy[d] ?? state.capacity;
      if ((mins.get(d) || 0) + t.min > capD) continue;
      let begin = minuteOfDay(state.time);
      const blocked = [...(slots.get(d) || [])];
      if (nextMeetings[d]) blocked.push(nextMeetings[d]);
      for (const [a, b] of blocked.sort((x, y) => x[0] - y[0])) {
        if (begin < b && begin + t.min > a) begin = b;
      }
      if (begin + t.min > 1440) continue;
      t.date = d;
      t.time = clockTime(begin);
      placed = true;
      break;
    }
    t.conflict = !placed;
    if (!placed) conflicts++;
    if (t.date !== prevDate) movedCount++;
    reserve(t);
  }

  return {
    nextState: { ...state, tasks, busy: nextBusy, meetings: nextMeetings },
    conflicts,
    movedCount,
  };
}

export function exportICS(tasks) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UPSCChakra//Study Plan//EN',
    'CALSCALE:GREGORIAN',
  ];
  const stamp = (x) => x.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  for (const t of tasks.filter((x) => !x.done)) {
    const start = new Date(`${t.date}T${t.time || '08:00'}:00+05:30`);
    if (Number.isNaN(start.getTime())) continue;
    const end = new Date(start.getTime() + (t.min || 45) * 60000);
    const summary = String(t.title || '')
      .replace(/\\/g, '\\\\')
      .replace(/[,;]/g, '\\$&')
      .replace(/[\r\n]+/g, ' ');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${t.id}@upsc-chakra`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${summary}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT10M',
      'DESCRIPTION:UPSC Study block begins in 10 minutes',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  triggerDownload('upsc-study-plan.ics', lines.join('\r\n'), 'text/calendar');
}

export function exportQuestionsCsv(rows) {
  const fields = [
    'year',
    'paper',
    'number',
    'marks',
    'subject',
    'microTopicId',
    'subSyllabusPoint',
    'questionType',
    'difficulty',
    'staticVsDynamic',
    'question',
    'source',
    'official',
  ];
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const csv = '\uFEFF' + [fields, ...rows.map((r) => fields.map((f) => r[f]))].map((r) => r.map(cell).join(',')).join('\r\n');
  triggerDownload('upsc-30yr-pyqs.csv', csv, 'text/csv;charset=utf-8');
}

export function triggerDownload(filename, content, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

/**
 * Compute 6-pillar mastery breakdown for a micro-topic:
 * Lectures, Notes, Reference Book Chapters, Tests, PYQs, Practice Questions
 */
export function computeMicroTopicCoverage(topic, state, masteredCountForTopic = 0) {
  const pd = state.pillarDone || {};
  const id = topic.id;
  const chapters = topic.bookChapters || [];
  const chDone = chapters.filter((_, i) => pd[`${id}:ch:${i}`]).length;
  const chPct = chapters.length ? Math.round((chDone / chapters.length) * 100) : pd[`${id}:chapters`] ? 100 : 0;

  const isMastered = (state.masteredMicroTopics || []).includes(id);
  const lecDone = Boolean(pd[`${id}:lectures`]) || isMastered;
  const notesDone = Boolean(pd[`${id}:notes`]) || isMastered;
  const testsDone = Boolean(pd[`${id}:tests`]);
  const pyqDone = Boolean(pd[`${id}:pyqs`]) || masteredCountForTopic > 0;
  const practiceDone = Boolean(pd[`${id}:practice`]);

  const pillars = [
    { key: 'lectures', label: 'Lectures', pct: lecDone ? 100 : 0, done: lecDone },
    { key: 'notes', label: 'Notes', pct: notesDone ? 100 : 0, done: notesDone },
    { key: 'chapters', label: `Ref Books (${chDone}/${Math.max(1, chapters.length)})`, pct: chPct, done: chPct >= 100 },
    { key: 'tests', label: 'Tests', pct: testsDone ? 100 : 0, done: testsDone },
    { key: 'pyqs', label: 'PYQs', pct: pyqDone ? 100 : 0, done: pyqDone },
    { key: 'practice', label: 'Practice', pct: practiceDone ? 100 : 0, done: practiceDone },
  ];
  const overall = Math.round(pillars.reduce((s, p) => s + p.pct, 0) / pillars.length);
  return { pillars, overall, chDone, chTotal: chapters.length };
}

export function isLocalRuntime() {
  return (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  );
}

export function docHref(offlineUrl, remoteUrl) {
  if (isLocalRuntime()) {
    return offlineUrl || normalizeCloudUrl(remoteUrl) || '';
  }
  return normalizeCloudUrl(remoteUrl) || '';
}

export function normalizeCloudUrl(remoteUrl) {
  if (!remoteUrl || typeof remoteUrl !== 'string') return '';
  const m = remoteUrl.match(/[?&]pdf=([^&]+)/);
  if (m) return decodeURIComponent(m[1]);
  return remoteUrl;
}
