import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  AlertTriangle,
  Plus,
  CalendarClock,
  ArrowRight,
  Sparkles,
  BookOpen,
  Video,
  Target,
  Flame,
  Play,
  Pause,
  RotateCcw,
  Sliders,
  Compass,
  Award,
  ExternalLink,
  RefreshCw,
  Bot,
  Cloud,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Layers,
} from 'lucide-react';
import CollapsibleSection from './CollapsibleSection';
import {
  todayIST,
  shiftDate,
  fmtDate,
  isLate,
  isAtLimit,
  dayCapacity,
  daysBetween,
  computeMicroTopicCoverage,
  docHref,
} from '../utils/scheduler';

const SANKALP_QUOTES = [
  {
    verse: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।',
    author: 'Bhagavad Gita 2.47 · Nishkama Karma',
    text: 'Command today’s 6 hours with full presence—Prelims cutoff & Mains rank are mathematical byproducts of daily execution.',
  },
  {
    verse: 'योगः कर्मसु कौशलम्।',
    author: 'Bhagavad Gita 2.50 · Excellence in Action',
    text: 'Excellence is not occasional brilliance; it is completing today’s 2 parallel modules, revising notes tonight, and solving 10 PYQs.',
  },
  {
    verse: 'उद्धरेदात्मनात्मानं नात्मानमवसादयेत्।',
    author: 'Bhagavad Gita 6.5 · Self-Mastery',
    text: 'Elevate yourself by discipline—protect deep morning study blocks before notifications touch your attention.',
  },
  {
    verse: 'Read limited sources 10 times rather than 10 sources once.',
    author: 'Shruti Sharma · AIR 1, UPSC CSE 2021',
    text: 'Consolidation beats accumulation. Lock Laxmikanth, Spectrum, Shankar IAS & your handwritten class annotations tight.',
  },
  {
    verse: 'Structure, Constitutional Articles & Micro-Diagrams turn 95 into 125+.',
    author: 'Anudeep Durishetty · AIR 1, UPSC CSE 2017',
    text: 'Never write generic prose—anchor every Mains point with a committee name, SC judgment, data point, or schematic.',
  },
  {
    verse: 'Consistency on ordinary Tuesdays decides the final list.',
    author: 'Shakti Dubey · AIR 1, UPSC CSE 2024',
    text: 'When backlog threatens, compress and transfer cleanly inside your carry-over guardrail—never break the chain.',
  },
];

const FEATURED_STANDARD_BOOKS = [
  { bookId: 'laxmikanth-8e', label: 'M. Laxmikanth (8th Ed)', tag: 'Polity' },
  { bookId: 'udaan-modern-india', label: 'Modern India & Spectrum', tag: 'History' },
  { bookId: 'shankar-env-10e', label: 'Shankar IAS Env (10th Ed)', tag: 'Environment' },
  { bookId: 'vivek-singh-economy', label: 'Vivek Singh Economy 450', tag: 'Economy' },
  { bookId: 'udaan-polity', label: 'PW Udaan Polity', tag: 'Revision' },
  { bookId: 'udaan-art-culture', label: 'Art & Culture + NCERT', tag: 'Culture' },
];

function getISTGreeting() {
  const hr = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date())
  );
  if (hr < 12) return 'Shubh Prabhat (Good Morning)';
  if (hr < 17) return 'Good Afternoon';
  return 'Shubh Sandhya (Good Evening)';
}

export default function StudyDesk({
  day,
  setDay,
  state,
  authUser,
  sarrthi,
  syllabus,
  roadmap,
  referenceBooks,
  questionsCount,
  onToggleTask,
  onOpenTaskModal,
  onOpenRebalance,
  onNavigate,
  onScheduleBatchItem,
  onInspectSource,
  onJumpToPyq,
  onUpdateHomeConfig,
  onLogFocusMinutes,
  onOpenKrishna,
}) {
  const today = todayIST();
  const dow = (new Date(day + 'T12:00Z').getUTCDay() + 6) % 7;
  const weekStart = shiftDate(day, -dow);

  const hc = {
    aspirantName: authUser?.profile?.aspirantName || authUser?.displayName || 'Aspirant',
    serviceDream: authUser?.profile?.serviceDream || 'IAS · CSE 2027',
    optionalSubject: authUser?.profile?.optionalSubject || 'History Optional',
    stage: authUser?.profile?.stage || 'Integrated Prelims + Mains',
    motto:
      authUser?.profile?.motto ||
      'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन — Focus on the process today, rank follows.',
    dailyGoalMin: authUser?.profile?.dailyGoalMin || 420,
    focusPresetMin: 50,
    quoteIdx: 0,
    visibleWidgets: {
      gitaSpark: true,
      focusTimer: true,
      cloudLibrary: true,
      roadmapBundle: true,
      guardrails: true,
    },
    ...(state.homeConfig || {}),
  };
  const vis = hc.visibleWidgets || {};

  const [showCustomizer, setShowCustomizer] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(() => Number(hc.quoteIdx || 0) % SANKALP_QUOTES.length);
  const [quickPrompt, setQuickPrompt] = useState('');

  // Deep-Work Pomodoro / UPSC Sprint Timer
  const [timerPreset, setTimerPreset] = useState(Number(hc.focusPresetMin) || 50);
  const [secondsLeft, setSecondsLeft] = useState((Number(hc.focusPresetMin) || 50) * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          onLogFocusMinutes?.(timerPreset);
          return timerPreset * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerPreset, onLogFocusMinutes]);

  const handleSelectPreset = (mins) => {
    setTimerRunning(false);
    setTimerPreset(mins);
    setSecondsLeft(mins * 60);
    onUpdateHomeConfig?.({ focusPresetMin: mins });
  };

  const dayTasks = state.tasks
    .filter((t) => t.date === day)
    .sort((a, b) => a.time.localeCompare(b.time));
  const pendingAll = state.tasks.filter((t) => !t.done);
  const overdueList = pendingAll.filter((t) => isLate(t, today));
  const atLimitList = pendingAll.filter((t) => isAtLimit(t, state.cap, today));

  const doneMins = dayTasks.filter((t) => t.done).reduce((s, t) => s + Number(t.min || 0), 0);
  const totalMins = dayTasks.reduce((s, t) => s + Number(t.min || 0), 0);
  const capMins = dayCapacity(state, day);
  const nextTask = dayTasks.find((t) => !t.done);

  const focusToday = state.studyStreak?.focusDate === today ? Number(state.studyStreak?.focusMinutesToday || 0) : 0;
  const combinedStudyMinsToday = doneMins + focusToday;
  const goalPct = Math.min(100, Math.round((combinedStudyMinsToday / Math.max(60, hc.dailyGoalMin)) * 100));
  const streakDays = state.studyStreak?.count || 1;

  const batchSessions = sarrthi?.schedule?.[day] || [];
  const daysToTarget = state.target ? daysBetween(today, state.target) : null;

  // Personalized Prep & Progress Insights computed from user's real progress
  const prepInsights = useMemo(() => {
    const mts = syllabus.microTopics || [];
    const bySubj = new Map();
    let sumPct = 0;
    for (const m of mts) {
      const cov = computeMicroTopicCoverage(m, state).overall;
      sumPct += cov;
      const cur = bySubj.get(m.subject) || { sum: 0, count: 0, sampleMt: m.id };
      cur.sum += cov;
      cur.count += 1;
      bySubj.set(m.subject, cur);
    }
    const overallPct = Math.round(sumPct / Math.max(1, mts.length));
    const subjArr = [...bySubj.entries()].map(([subject, v]) => ({
      subject,
      pct: Math.round(v.sum / Math.max(1, v.count)),
      sampleMt: v.sampleMt,
    }));
    subjArr.sort((a, b) => a.pct - b.pct);
    const weakest = subjArr[0] || { subject: 'Indian Polity', pct: 0, sampleMt: 'PRE-POL-01' };
    const strongest = subjArr[subjArr.length - 1] || weakest;
    const pyqCount = Object.keys(state.attempts || {}).length;
    const revisitCount = Object.values(state.attempts || {}).filter((v) => v === 'Revisit').length;
    const confidentCount = Object.values(state.attempts || {}).filter((v) => v === 'Confident').length;
    const accuracyPct = pyqCount ? Math.round((confidentCount / pyqCount) * 100) : 0;
    const remainingTopics = Math.max(0, mts.length - (state.masteredMicroTopics?.length || 0));
    const daysPerTopic = daysToTarget && remainingTopics ? (daysToTarget / remainingTopics).toFixed(1) : '3.5';

    return {
      overallPct,
      weakest,
      strongest,
      pyqCount,
      revisitCount,
      accuracyPct,
      remainingTopics,
      daysPerTopic,
    };
  }, [syllabus.microTopics, state, daysToTarget]);

  // Select active Roadmap Day cleanly (defaults to today e.g. Day 2 on 2026-12-13!)
  const roadmapDays = roadmap?.days || [];
  const activeRoadmapIdx = Math.max(
    0,
    roadmapDays.findIndex((d) => d.date === day)
  );
  const activeRoadmapDay = roadmapDays[activeRoadmapIdx] || roadmapDays[0];

  const sarrthiPct = Math.round(
    (100 * state.completedSarrthi.length) / Math.max(1, sarrthi?.items?.length || 824)
  );

  let actionDirective = 'Protect your Morning Lecture Slot first, then revise its split reference chapters in the afternoon.';
  if (atLimitList.length > 0) {
    actionDirective = `${atLimitList.length} block(s) hit your ${state.cap}-day carry-over guardrail. Compress or transfer immediately.`;
  } else if (overdueList.length > 0) {
    actionDirective = `${overdueList.length} overdue block(s) detected. Use "Busy Day Transfer" to rebalance without exceeding your limit.`;
  } else if (nextTask) {
    actionDirective = `Protect ${nextTask.min} mins at ${nextTask.time} IST for "${nextTask.title}" (due ${fmtDate(nextTask.due)}).`;
  } else if (prepInsights.revisitCount > 0) {
    actionDirective = `You have ${prepInsights.revisitCount} Revisit-flagged PYQ(s). Clear them right after today’s lectures to lock retention.`;
  }

  const featuredBookItems = useMemo(() => {
    const books = referenceBooks?.books || [];
    const chs = referenceBooks?.chapters || [];
    return FEATURED_STANDARD_BOOKS.map((fb) => {
      const bookMeta = books.find((b) => b.bookId === fb.bookId);
      const firstCh = chs.find((c) => c.bookId === fb.bookId);
      return {
        ...fb,
        bookMeta,
        firstCh,
        cloudUrl: bookMeta?.cloudUrl || firstCh?.portalUrl || '',
        offlineUrl: firstCh?.offlineUrl || '',
        chCount: bookMeta?.chaptersCount || chs.filter((c) => c.bookId === fb.bookId).length,
      };
    });
  }, [referenceBooks]);

  const activeSpark = SANKALP_QUOTES[quoteIdx % SANKALP_QUOTES.length];
  const timerMM = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const timerSS = String(secondsLeft % 60).padStart(2, '0');

  const toggleWidget = (key) => {
    onUpdateHomeConfig?.({
      visibleWidgets: { ...vis, [key]: !vis[key] },
    });
  };

  return (
    <div className="stack" style={{ gap: 24 }}>
      {/* 7-Day Interactive Strip */}
      <div className="week-strip">
        {Array.from({ length: 7 }, (_, i) => {
          const d = shiftDate(weekStart, i);
          const hasTasks = state.tasks.some((t) => t.date === d && !t.done);
          const hasBatch = (sarrthi?.schedule?.[d] || []).length > 0;
          return (
            <button
              key={d}
              className={`day-pill ${day === d ? 'active' : ''}`}
              onClick={() => setDay(d)}
            >
              <span className="wd">{fmtDate(d, { weekday: 'short' })}</span>
              <span className="dt">{d.slice(-2)}</span>
              {(hasTasks || hasBatch) && <span className="dot" />}
            </button>
          );
        })}
      </div>

      {/* Motivational Sankalp Command Hero with Personalized Greeting */}
      <div className="hero-card hero-sankalp">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 24, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 560px', maxWidth: 790 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="hero-badge-gold">{hc.serviceDream}</span>
              <span className="hero-eyebrow">
                {getISTGreeting()}, {hc.aspirantName} · {hc.optionalSubject} · {streakDays}d Streak
              </span>
              <span className="hero-chip-btn" style={{ cursor: 'default', borderColor: 'rgba(52,211,153,0.45)', color: '#a7f3d0' }}>
                <Clock size={11} /> Auto-Sync: Daily 10 AM IST
              </span>
              <button
                type="button"
                className="hero-chip-btn"
                onClick={() => setShowCustomizer((v) => !v)}
              >
                <Sliders size={12} /> {showCustomizer ? 'Hide Customizer' : 'Customize Home'}
              </button>
            </div>

            <h2 className="hero-title" style={{ fontSize: 28 }}>
              {nextTask?.title ||
                (activeRoadmapDay
                  ? `Day ${activeRoadmapDay.dayNum}: ${(activeRoadmapDay.activeModules || []).join(' + ')}`
                  : 'Build Today’s Winning Momentum')}
            </h2>

            <p className="hero-meta" style={{ fontSize: 14.5, marginBottom: 14 }}>
              {hc.motto}
            </p>

            {/* Personalized Prep & Progress Diagnostic Pills */}
            <div className="insight-banner-grid">
              <div className="insight-pill-card">
                <div className="small" style={{ color: '#fde68a', fontWeight: 700 }}>
                  <TrendingUp size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  PERSONALIZED PACE
                </div>
                <div style={{ fontSize: 12.5, color: '#e0e7ff', marginTop: 3 }}>
                  {prepInsights.remainingTopics} topics left · <strong>{prepInsights.daysPerTopic}d</strong> budget/topic toward {hc.serviceDream}
                </div>
              </div>
              <div className="insight-pill-card">
                <div className="small" style={{ color: '#a7f3d0', fontWeight: 700 }}>
                  <Target size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  PRIORITY BOOSTER ({prepInsights.weakest.pct}%)
                </div>
                <div style={{ fontSize: 12.5, color: '#e0e7ff', marginTop: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span>Focus: <strong>{prepInsights.weakest.subject}</strong></span>
                  <button
                    type="button"
                    className="hero-chip-btn"
                    style={{ padding: '2px 8px', fontSize: 11 }}
                    onClick={() => onJumpToPyq?.(prepInsights.weakest.sampleMt)}
                  >
                    Drill &rarr;
                  </button>
                </div>
              </div>
              <div className="insight-pill-card">
                <div className="small" style={{ color: '#93c5fd', fontWeight: 700 }}>
                  <Flame size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  PYQ &amp; RETENTION SCORE
                </div>
                <div style={{ fontSize: 12.5, color: '#e0e7ff', marginTop: 3 }}>
                  {prepInsights.pyqCount} solved · {prepInsights.accuracyPct}% confidence · {prepInsights.revisitCount} Revisit
                </div>
              </div>
            </div>

            {vis.gitaSpark !== false && (
              <div className="hero-spark-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: '#fde68a' }}>
                    <Compass size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {activeSpark.verse}
                  </span>
                  <button
                    type="button"
                    className="hero-chip-btn"
                    onClick={() => {
                      const next = (quoteIdx + 1) % SANKALP_QUOTES.length;
                      setQuoteIdx(next);
                      onUpdateHomeConfig?.({ quoteIdx: next });
                    }}
                  >
                    <RefreshCw size={11} /> Next Spark
                  </button>
                </div>
                <div style={{ fontSize: 13, color: '#e0e7ff', lineHeight: 1.55 }}>
                  {activeSpark.text} <span style={{ color: '#c7d2fe', fontWeight: 600 }}>— {activeSpark.author}</span>
                </div>
              </div>
            )}

            {/* One-Prompt Krishna Assistant Command Bar */}
            <form
              className="krishna-inline-bar"
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickPrompt.trim()) {
                  onOpenKrishna?.('');
                  return;
                }
                onOpenKrishna?.(quickPrompt.trim());
                setQuickPrompt('');
              }}
            >
              <Bot size={18} color="#fde68a" style={{ flexShrink: 0 }} />
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="Ask Krishna Super Agent anything: 'Explain Preamble from Laxmikanth', 'Swap modules to History + Env', 'Grade my answer'..."
              />
              <button type="submit" className="btn btn-sm" style={{ background: '#fde68a', borderColor: '#fde68a', color: '#1e1b4b', fontWeight: 700 }}>
                Ask Krishna
              </button>
            </form>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
              {nextTask ? (
                <button className="btn btn-emerald" onClick={() => onToggleTask(nextTask.id)}>
                  <Check size={16} /> Complete Next Block
                </button>
              ) : (
                <button className="btn" style={{ background: '#fde68a', borderColor: '#fde68a', color: '#1e1b4b' }} onClick={() => onNavigate('Roadmap')}>
                  <BookOpen size={16} /> Open Full 120d Roadmap
                </button>
              )}
              <button
                className="btn"
                style={{ background: 'rgba(255,255,255,0.14)', borderColor: 'rgba(255,255,255,0.28)', color: '#fff' }}
                onClick={() => onOpenRebalance(day)}
              >
                <CalendarClock size={16} /> Busy Day / Transfer
              </button>
              <button
                className="btn"
                style={{ background: 'rgba(255,255,255,0.14)', borderColor: 'rgba(255,255,255,0.28)', color: '#fff' }}
                onClick={() => onOpenKrishna?.('Show today’s aligned daily digest with lectures, notes, PYQs & topper additions')}
              >
                <Sparkles size={16} /> Krishna Daily Digest
              </button>
            </div>
          </div>

          {/* Right Hero Wing: Countdown + Deep Work Progress */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 235 }}>
            <div className="hero-stat-glass">
              <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: '#c7d2fe' }}>PRELIMS / TARGET COUNTDOWN</div>
              <div style={{ fontSize: 32, fontWeight: 800, fontFamily: 'var(--font-display)', lineHeight: 1.1, marginTop: 4 }}>
                {daysToTarget !== null ? `${daysToTarget} Days` : '—'}
              </div>
              <div style={{ fontSize: 12, color: '#e0e7ff', marginTop: 4 }}>
                {state.target ? `Exam Date: ${fmtDate(state.target, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Set exam target in Settings'}
              </div>
            </div>

            <div className="hero-stat-glass">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--font-mono)', color: '#c7d2fe', marginBottom: 6 }}>
                <span>TODAY’S DEEP WORK</span>
                <span style={{ color: '#fde68a', fontWeight: 700 }}>{goalPct}%</span>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                {(combinedStudyMinsToday / 60).toFixed(1)}h / {(hc.dailyGoalMin / 60).toFixed(1)}h
              </div>
              <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.18)', marginTop: 8, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${goalPct}%`, background: '#34d399', borderRadius: 99 }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inline Custom Homescreen Customizer */}
      {showCustomizer && (
        <section className="card planner-customizer">
          <div className="card-header" style={{ marginBottom: 14 }}>
            <h3 className="card-title"><Sliders size={17} color="#4f46e5" /> Customize Your Homescreen &amp; Sankalp Identity</h3>
            <button type="button" className="btn btn-sm" onClick={() => setShowCustomizer(false)}>Done</button>
          </div>
          <div className="grid-3" style={{ gap: 14 }}>
            <div className="form-field">
              <label>Aspirant Name</label>
              <input
                className="input"
                value={hc.aspirantName}
                onChange={(e) => onUpdateHomeConfig?.({ aspirantName: e.target.value })}
                placeholder="Your Name"
              />
            </div>
            <div className="form-field">
              <label>Target Service &amp; Year Badge</label>
              <input
                className="input"
                value={hc.serviceDream}
                onChange={(e) => onUpdateHomeConfig?.({ serviceDream: e.target.value })}
                placeholder="IAS · CSE 2027"
              />
            </div>
            <div className="form-field">
              <label>Daily Study Target (Hours)</label>
              <select
                className="select"
                style={{ maxWidth: '100%' }}
                value={hc.dailyGoalMin}
                onChange={(e) => onUpdateHomeConfig?.({ dailyGoalMin: Number(e.target.value) })}
              >
                <option value={240}>4 Hours (Working / Part-Time)</option>
                <option value={360}>6 Hours (Balanced Foundation)</option>
                <option value={420}>7 Hours (Topper Standard)</option>
                <option value={480}>8 Hours (Full-Time Intensive)</option>
                <option value={600}>10 Hours (Prelims / Mains Sprint)</option>
              </select>
            </div>
          </div>
          <div className="form-field" style={{ marginTop: 12 }}>
            <label>Personal Sankalp Mantra</label>
            <input
              className="input"
              style={{ width: '100%' }}
              value={hc.motto}
              onChange={(e) => onUpdateHomeConfig?.({ motto: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, alignItems: 'center' }}>
            <span className="small" style={{ fontWeight: 700, color: 'var(--muted)' }}>Visible Widgets:</span>
            {[
              ['gitaSpark', 'Gita & Topper Spark'],
              ['roadmapBundle', 'Center Day Lecture Bundle'],
              ['focusTimer', 'Deep-Focus Timer'],
              ['cloudLibrary', 'Cloud Standard Books'],
              ['guardrails', 'Topper Guardrails'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`tag ${vis[k] !== false ? 'tag-primary' : ''}`}
                style={{ cursor: 'pointer', padding: '6px 10px' }}
                onClick={() => toggleWidget(k)}
              >
                {vis[k] !== false ? '✓ ' : '+ '}{lbl}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 4 KPI Metrics */}
      <div className="grid-4">
        <div className="stat-tile">
          <div className="stat-label">
            <span>Micro-Syllabus Covered</span>
            <Target size={15} color="#4f46e5" />
          </div>
          <div className="stat-val">{prepInsights.overallPct}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${prepInsights.overallPct}%` }} />
          </div>
          <div className="stat-sub">
            {state.masteredMicroTopics.length} / {syllabus.microTopics.length} micro-topics · Strongest: {prepInsights.strongest.subject}
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <span>Course Module Progress</span>
            <Video size={15} color="#059669" />
          </div>
          <div className="stat-val">{sarrthiPct}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${sarrthiPct}%` }} />
          </div>
          <div className="stat-sub">
            {state.completedSarrthi.length} / {sarrthi?.items?.length || 824} aligned resources
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <span>30-Yr PYQs Practiced</span>
            <Flame size={15} color="#d97706" />
          </div>
          <div className="stat-val">{prepInsights.pyqCount}</div>
          <div className="stat-sub">
            {prepInsights.revisitCount} Revisit · {questionsCount.toLocaleString()} total PYQs
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <span>Backlog Health ({state.cap}d Cap)</span>
            <AlertTriangle size={15} color={atLimitList.length ? '#e11d48' : overdueList.length ? '#d97706' : '#059669'} />
          </div>
          <div className="stat-val" style={{ color: atLimitList.length ? 'var(--rose)' : overdueList.length ? 'var(--amber)' : 'var(--emerald)' }}>
            {atLimitList.length ? `${atLimitList.length} At Limit` : overdueList.length ? `${overdueList.length} Overdue` : 'On Track'}
          </div>
          <div className="stat-sub">
            {totalMins}m planned / {capMins}m day capacity
          </div>
        </div>
      </div>

      {/* CENTER-STAGE SHOWCASE: Day N · Recommended Lecture & Notes Bundle */}
      {vis.roadmapBundle !== false && activeRoadmapDay && (() => {
        const slots = activeRoadmapDay.slots || [];
        const lectureSlots = slots.filter((s) => s.kind?.includes('Lecture') || s.hourLabel?.includes('Slot 1') || s.hourLabel?.includes('Slot 2'));
        const dayNotes = [];
        const seenN = new Set();
        const dayRefs = [];
        const seenR = new Set();
        const dayTests = [];
        const seenT = new Set();
        const dayToppers = [];
        const seenTop = new Set();
        for (const s of slots) {
          for (const n of s.classNotes || []) {
            if (!seenN.has(n.offlineUrl || n.title)) {
              seenN.add(n.offlineUrl || n.title);
              dayNotes.push(n);
            }
          }
          for (const r of s.refChapters || []) {
            if (!seenR.has(r.id)) {
              seenR.add(r.id);
              dayRefs.push(r);
            }
          }
          for (const t of s.matchingTests || []) {
            if (!seenT.has(t.offlineUrl || t.title)) {
              seenT.add(t.offlineUrl || t.title);
              dayTests.push(t);
            }
          }
          for (const tv of s.topperValueAdditions || []) {
            const tk = `${tv.topper}::${tv.title}`;
            if (!seenTop.has(tk)) {
              seenTop.add(tk);
              dayToppers.push(tv);
            }
          }
        }
        return (
          <section className="roadmap-center-spotlight">
            <div className="spotlight-header">
              <div style={{ textAlign: 'center', maxWidth: 780, margin: '0 auto' }}>
                <div className="pill-row" style={{ justifyContent: 'center', marginBottom: 8 }}>
                  <span className="tag tag-primary">TODAY’S CENTER COMMAND STAGE</span>
                  <span className="tag tag-emerald">
                    Parallel Modules: {(activeRoadmapDay.activeModules || []).join(' + ')} ({activeRoadmapDay.parallelCount || 2}/2 max)
                  </span>
                  <span className="tag tag-amber">{Math.round((activeRoadmapDay.totalMinutes / 60) * 10) / 10} hrs total</span>
                </div>
                <h2 style={{ fontSize: 23, fontWeight: 800, color: 'var(--ink)' }}>
                  Day {activeRoadmapDay.dayNum} · Recommended Lecture &amp; Notes Bundle
                </h2>
                <div className="small muted" style={{ marginTop: 4 }}>
                  {fmtDate(activeRoadmapDay.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Vision-OCR Handouts, Split Reference Chapters &amp; Rank 1–10 Value Additions aligned 1:1
                </div>

                {/* Centered Day Switcher */}
                <div style={{ display: 'inline-flex', gap: 8, marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={activeRoadmapIdx <= 0}
                    onClick={() => roadmapDays[activeRoadmapIdx - 1] && setDay(roadmapDays[activeRoadmapIdx - 1].date)}
                  >
                    <ChevronLeft size={14} /> Prev Day
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => setDay(today)}
                  >
                    Today ({fmtDate(today, { day: 'numeric', month: 'short' })})
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={activeRoadmapIdx >= roadmapDays.length - 1}
                    onClick={() => roadmapDays[activeRoadmapIdx + 1] && setDay(roadmapDays[activeRoadmapIdx + 1].date)}
                  >
                    Next Day <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Side-by-Side Centered Lecture & Consolidation Cards */}
            <div className="lecture-spotlight-grid">
              {slots.map((s) => (
                <div
                  key={s.slotId}
                  className="spotlight-slot-card"
                  style={{ borderTop: `4px solid ${s.barColor || '#4f46e5'}` }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="tag tag-primary">{s.timeRangeIST} ({s.durationMin}m)</span>
                    <span className="mono small" style={{ color: 'var(--muted)' }}>{s.subject} · {s.microTopicId}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--ink)', lineHeight: 1.4 }}>{s.title}</div>
                  {s.annotationSummary && (
                    <div className="small" style={{ color: 'var(--ink-secondary)', marginTop: 6, background: 'var(--bg)', padding: '6px 9px', borderRadius: 8 }}>
                      <strong>Annotation Scope:</strong> {s.annotationSummary}
                    </div>
                  )}
                  {s.linkUrl && (
                    <div style={{ marginTop: 8 }}>
                      <a href={s.linkUrl} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ fontSize: 11.5 }}>
                        <Video size={12} /> {s.linkLabel || 'Open Class'} <ExternalLink size={11} />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Aligned Study Bundles inside Centered Card (Collapsed by default) */}
            {(dayNotes.length > 0 || dayRefs.length > 0 || dayTests.length > 0 || dayToppers.length > 0) && (
              <div style={{ marginTop: 16 }}>
                <CollapsibleSection
                  defaultOpen={false}
                  title={`View Attached Notes, Reference Chapters, Tests & Topper Pointers (${dayNotes.length + dayRefs.length + dayTests.length + dayToppers.length} items)`}
                  badge="Day Bundle"
                  bodyStyle={{ marginTop: 12, paddingTop: 12 }}
                >
                  <div className="grid-2" style={{ gap: 16 }}>
                    {dayNotes.length > 0 && (
                      <div className="spotlight-bundle-box">
                        <div className="small" style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Layers size={14} color="#4f46e5" /> Attached Class Notes, Handouts &amp; Annotations ({dayNotes.length})
                        </div>
                        <div className="pill-row">
                          {dayNotes.slice(0, 6).map((n, ni) => (
                            <button
                              key={n.id || ni}
                              type="button"
                              className="tag tag-primary"
                              style={{ cursor: 'pointer' }}
                              onClick={() => (onInspectSource ? onInspectSource(n) : window.open(docHref(n.offlineUrl, n.portalUrl), '_blank'))}
                            >
                              {n.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {dayRefs.length > 0 && (
                      <div className="spotlight-bundle-box">
                        <div className="small" style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <BookOpen size={14} color="#059669" /> Aligned Split Reference Book Chapters ({dayRefs.length})
                        </div>
                        <div className="pill-row">
                          {dayRefs.slice(0, 6).map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              className="tag tag-emerald"
                              style={{ cursor: 'pointer' }}
                              onClick={() => (onInspectSource ? onInspectSource(c) : window.open(docHref(c.offlineUrl, c.portalUrl), '_blank'))}
                            >
                              {c.bookTitle.split('—')[0].trim()} · Ch.{c.chNum}: {c.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {dayTests.length > 0 && (
                      <div className="spotlight-bundle-box">
                        <div className="small" style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Target size={14} color="#d97706" /> Matched Assignments &amp; PYQ Sheets ({dayTests.length})
                        </div>
                        <div className="pill-row">
                          {dayTests.slice(0, 5).map((t, ti) => (
                            <button
                              key={t.id || ti}
                              type="button"
                              className="tag tag-amber"
                              style={{ cursor: 'pointer' }}
                              onClick={() => (onInspectSource ? onInspectSource(t) : window.open(docHref(t.offlineUrl, t.portalUrl), '_blank'))}
                            >
                              {t.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {dayToppers.length > 0 && (
                      <div className="spotlight-bundle-box">
                        <div className="small" style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Award size={14} color="#7c3aed" /> Rank 1–10 Topper Value Additions ({dayToppers.length})
                        </div>
                        <div className="pill-row">
                          {dayToppers.slice(0, 4).map((tv, tvi) => (
                            <a
                              key={tv.id || tvi}
                              href={docHref(tv.offlineUrl, tv.remoteUrl) || '#'}
                              target="_blank"
                              rel="noreferrer"
                              className="tag"
                              style={{ textDecoration: 'none', borderColor: '#c4b5fd', color: '#5b21b6' }}
                              title={tv.pointer}
                            >
                              {tv.topper} · {tv.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CollapsibleSection>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 18 }}>
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('Roadmap')}>
                Customize Hourly Roadmap ({lectureSlots.length || slots.length} blocks)
              </button>
              {activeRoadmapDay.microTopicIds?.[0] && onJumpToPyq && (
                <button className="btn btn-sm" onClick={() => onJumpToPyq(activeRoadmapDay.microTopicIds[0])}>
                  Drill Matched PYQs ({activeRoadmapDay.microTopicIds[0]})
                </button>
              )}
              <button className="btn btn-sm" onClick={() => onNavigate('Studio')}>
                Mains QCA Studio
              </button>
            </div>
          </section>
        );
      })()}

      {/* Optional Widget Strip: Deep-Focus Sprint Timer + Cloud Standard Books Vault */}
      {(vis.focusTimer !== false || vis.cloudLibrary !== false) && (
        <div className="grid-2">
          {vis.focusTimer !== false && (
            <section className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
              <div className="card-header" style={{ marginBottom: 4 }}>
                <h3 className="card-title"><Clock size={17} color="#4f46e5" /> Deep-Work Sprint Timer</h3>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[25, 50, 90].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`btn btn-sm ${timerPreset === m ? 'btn-primary' : ''}`}
                      onClick={() => handleSelectPreset(m)}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 38, fontWeight: 800, color: timerRunning ? '#4f46e5' : 'var(--ink)' }}>
                  {timerMM}:{timerSS}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${timerRunning ? 'btn-warn' : 'btn-primary'}`}
                    onClick={() => setTimerRunning((r) => !r)}
                  >
                    {timerRunning ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Start Sprint</>}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => { setTimerRunning(false); setSecondsLeft(timerPreset * 60); }}
                  >
                    <RotateCcw size={14} /> Reset
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-emerald"
                    onClick={() => {
                      setTimerRunning(false);
                      onLogFocusMinutes?.(timerPreset);
                      setSecondsLeft(timerPreset * 60);
                    }}
                  >
                    <Check size={14} /> Log +{timerPreset}m
                  </button>
                </div>
              </div>
              <div className="small muted">
                Logged Today: <strong>{focusToday} min</strong> focus sprints · Current Streak: <strong>{streakDays} day(s)</strong>
              </div>
            </section>
          )}

          {vis.cloudLibrary !== false && (
            <CollapsibleSection
              defaultOpen={false}
              title={`Cloud Standard Books & Topper Vault (${featuredBookItems.length} Books · 541 Chapters)`}
              badge="Google Drive Linked"
              icon={<Cloud size={17} color="#059669" />}
              actions={
                <button type="button" className="btn btn-sm" onClick={() => onNavigate('Sync')}>
                  All 541 Chapters &rarr;
                </button>
              }
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8 }}>
                {featuredBookItems.map((fb) => {
                  const href = docHref(fb.offlineUrl, fb.cloudUrl);
                  return (
                    <div key={fb.bookId} style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                        <span className="tag tag-emerald">{fb.tag}</span>
                        <span className="muted mono">{fb.chCount} ch</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--ink)' }}>{fb.label}</div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                        {fb.firstCh && (
                          <button type="button" className="btn btn-sm" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => onInspectSource?.(fb.firstCh)}>
                            Insights
                          </button>
                        )}
                        {href && (
                          <a href={href} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary" style={{ padding: '3px 8px', fontSize: 11 }}>
                            Open Cloud <ExternalLink size={10} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CollapsibleSection>
          )}
        </div>
      )}

      {/* Balanced 2-Column Workspace: Daily Routine & Timetable + Coach & Guardrails */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Daily Routine &amp; Action Items</h3>
              <div className="meta-line">
                <span>{doneMins} min done</span> · <span>{totalMins} min scheduled</span> · <span>{capMins} min available</span>
              </div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => onOpenTaskModal({ date: day })}>
              <Plus size={14} /> Add Block
            </button>
          </div>

          <div className="progress-track" style={{ marginBottom: 16 }}>
            <div className="progress-fill" style={{ width: `${Math.min(100, Math.round((100 * doneMins) / (totalMins || 1)))}%` }} />
          </div>

          {dayTasks.length === 0 ? (
            <div style={{ padding: '18px 0', textAlign: 'center', color: 'var(--muted)', fontSize: 13.5 }}>
              No personal study blocks on {fmtDate(day)} yet. Add one or ask Krishna Super Agent to schedule today’s modules.
            </div>
          ) : (
            <div>
              {dayTasks.map((t) => {
                const limit = isAtLimit(t, state.cap, today);
                return (
                  <div key={t.id} className="row-item">
                    <div className="row-left">
                      <button
                        className={`check-btn ${t.done ? 'done' : ''}`}
                        onClick={() => onToggleTask(t.id)}
                        aria-label={t.done ? 'Mark pending' : 'Mark complete'}
                      >
                        {t.done && <Check size={14} />}
                      </button>
                      <div style={{ minWidth: 0 }}>
                        <div className={`task-title ${t.done ? 'done' : ''}`}>{t.title}</div>
                        <div className="meta-line">
                          <span><Clock size={12} style={{ verticalAlign: 'middle' }} /> {t.time} IST</span>
                          <span>{t.min} min</span>
                          <span>Due {fmtDate(t.due)}</span>
                          {t.first && t.first !== t.date && (
                            <span className="tag tag-sky">Shifted from {fmtDate(t.first)}</span>
                          )}
                          {limit && <span className="tag tag-rose">At {state.cap}d Limit</span>}
                        </div>
                      </div>
                    </div>
                    <button className="btn btn-sm" onClick={() => onOpenTaskModal(t)}>
                      Edit
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px dashed var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h4 style={{ fontSize: 15, fontWeight: 700 }}>Foundation Batch Timetable · {fmtDate(day)}</h4>
              <button className="btn btn-sm" onClick={() => onNavigate('Sarrthi')}>
                Full Catalogue <ArrowRight size={13} />
              </button>
            </div>
            {batchSessions.length === 0 ? (
              <p style={{ fontSize: 13 }}>No live batch class scheduled for {fmtDate(day)} — ideal for backlog clearance, CSAT drills, or spaced revision.</p>
            ) : (
              batchSessions.map((sess, idx) => {
                const ref = `schedule:${day}:${idx}`;
                const planned = state.tasks.find((t) => t.ref === ref);
                return (
                  <div key={idx} className="row-item">
                    <div className="row-left">
                      <span className="tag tag-primary">Batch 7</span>
                      <div>
                        <div className="task-title">{sess}</div>
                        <div className="meta-line">
                          {planned ? `Planned for ${fmtDate(planned.date)} at ${planned.time} IST` : 'Not yet added to personal desk'}
                        </div>
                      </div>
                    </div>
                    <button
                      className="btn btn-sm"
                      onClick={() => (planned ? onOpenTaskModal(planned) : onScheduleBatchItem(day, idx, sess))}
                    >
                      {planned ? 'Edit Block' : '+ Plan Time'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <div className="stack">
          <section className="card" style={{ borderColor: atLimitList.length ? '#fecdd3' : 'var(--primary-border)', background: atLimitList.length ? '#fff1f2' : '#f8faff' }}>
            <div className="card-header" style={{ marginBottom: 8 }}>
              <h3 className="card-title">
                <Sparkles size={16} color={atLimitList.length ? '#e11d48' : '#4f46e5'} />
                Actionable Coach Insight
              </h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--ink)' }}>{actionDirective}</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-sm" onClick={() => onOpenRebalance(day)}>
                Rebalance Busy Day
              </button>
              <button className="btn btn-sm" onClick={() => onNavigate('Insights')}>
                2027 Predictor
              </button>
              <button className="btn btn-sm" onClick={() => onOpenKrishna?.('Analyze my current backlog, syllabus mastery & recommend what to prioritize next')}>
                Ask Krishna
              </button>
            </div>
          </section>

          {overdueList.length > 0 && (
            <section className="card">
              <div className="card-header">
                <h3 className="card-title">Overdue &amp; Carry-Over Queue</h3>
                <span className="tag tag-amber">{overdueList.length}</span>
              </div>
              {overdueList.slice(0, 5).map((t) => (
                <div key={t.id} className="row-item">
                  <div style={{ minWidth: 0 }}>
                    <div className="task-title">{t.title}</div>
                    <div className="meta-line">
                      Planned {fmtDate(t.date)} · Due {fmtDate(t.due)}
                    </div>
                  </div>
                  <button className="btn btn-sm" onClick={() => onOpenTaskModal(t)}>
                    Rescope
                  </button>
                </div>
              ))}
              <button className="btn btn-sm" style={{ marginTop: 10, width: '100%', justifyContent: 'center' }} onClick={() => onOpenRebalance(today)}>
                Auto-Transfer All Overdue Within {state.cap}d Cap
              </button>
            </section>
          )}

          {vis.guardrails !== false && (
            <CollapsibleSection
              defaultOpen={false}
              title="Topper Daily Guardrails & Execution Rules"
              badge="Strategy Rules"
              icon={<Award size={16} color="#059669" />}
            >
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--ink-secondary)', display: 'grid', gap: 8 }}>
                <li><strong>Strict 2-Module Cap:</strong> Never run &gt;2 parallel subjects at once—depth beats scattered multitasking.</li>
                <li><strong>10 AM IST Morning Refresh:</strong> Live Daily Newspaper (Indian Express), PIB/Budget updates &amp; RSS MCQs refresh automatically every morning at 10:00 AM IST.</li>
                <li><strong>Sunday Loop:</strong> Reserve Sundays for revising Mon–Sat static notes &amp; Revisit Queue mistakes.</li>
                <li><strong>PYQ &amp; CSAT Anchor:</strong> Solve 5 linked Prelims / 1 Mains PYQ after every lecture, plus 15 mins alternate-day CSAT.</li>
              </ul>
            </CollapsibleSection>
          )}
        </div>
      </div>
    </div>
  );
}
