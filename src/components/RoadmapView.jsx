import React, { useMemo, useState } from 'react';
import {
  CheckCircle2, Circle, Calendar, Clock, Sliders, ArrowUp, ArrowDown,
  FileText, BookOpen, Target, Sparkles, Lock, RotateCcw, ArrowRightLeft, Layers, Award
} from 'lucide-react';
import { DEFAULT_PLANNER_CONFIG, MAX_PARALLEL_MODULES } from '../utils/modulePlanner';
import { docHref } from '../utils/scheduler';
import CollapsibleSection from './CollapsibleSection';

export default function RoadmapView({
  roadmap,
  catalog = [],
  plannerConfig,
  onUpdatePlannerConfig,
  state,
  onToggleSlot,
  onJumpToPyq,
  onTransferMissedDay,
  onInspectSource,
}) {
  const days = roadmap?.days || [];
  const [selectedDayNum, setSelectedDayNum] = useState(1);
  const [search, setSearch] = useState('');
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [guardMsg, setGuardMsg] = useState('');

  const cfg = plannerConfig || DEFAULT_PLANNER_CONFIG;
  const activeModules = (cfg.activeModules || []).slice(0, MAX_PARALLEL_MODULES);
  const moduleQueue = cfg.moduleQueue || catalog.map((m) => m.id);
  const doneMap = state?.roadmapDone || {};

  const filteredDays = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return days;
    return days.filter((d) =>
      (d.activeModules || []).some((m) => m.toLowerCase().includes(q)) ||
      (d.slots || []).some((s) =>
        `${s.subject} ${s.title} ${s.unitDetail || ''} ${(s.classNotes || []).map((n) => n.title).join(' ')} ${(s.refChapters || []).map((c) => `${c.bookTitle} ${c.title}`).join(' ')}`
          .toLowerCase()
          .includes(q)
      )
    );
  }, [days, search]);

  const activeDay = useMemo(() => {
    return (
      filteredDays.find((d) => d.dayNum === selectedDayNum) ||
      filteredDays[0] ||
      days[0] ||
      null
    );
  }, [filteredDays, days, selectedDayNum]);

  const modMap = useMemo(() => new Map(catalog.map((m) => [m.id, m])), [catalog]);

  const handleToggleActiveModule = (modId) => {
    setGuardMsg('');
    const current = [...activeModules];
    if (current.includes(modId)) {
      if (current.length <= 1) {
        setGuardMsg('At least 1 active module is required.');
        return;
      }
      const next = current.filter((x) => x !== modId);
      onUpdatePlannerConfig?.({ ...cfg, activeModules: next });
      return;
    }
    if (current.length >= MAX_PARALLEL_MODULES) {
      setGuardMsg(`Hard limit reached (Max ${MAX_PARALLEL_MODULES} parallel modules). Uncheck one active module or use the queue below.`);
      return;
    }
    const next = [...current, modId].slice(0, MAX_PARALLEL_MODULES);
    const nextQueue = [modId, ...moduleQueue.filter((q) => q !== modId)];
    onUpdatePlannerConfig?.({ ...cfg, activeModules: next, moduleQueue: nextQueue });
  };

  const handleMoveQueue = (idx, dir) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= moduleQueue.length) return;
    const nextQ = [...moduleQueue];
    [nextQ[idx], nextQ[swapIdx]] = [nextQ[swapIdx], nextQ[idx]];
    onUpdatePlannerConfig?.({ ...cfg, moduleQueue: nextQ });
  };

  const handleBreakupChange = (kind, field, val) => {
    const num = Math.max(15, Math.min(360, Number(val) || 60));
    onUpdatePlannerConfig?.({
      ...cfg,
      [kind]: {
        ...cfg[kind],
        [field]: num,
      },
    });
  };

  const completedTotal = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const d of days) {
      for (const s of d.slots || []) {
        total++;
        if (doneMap[s.slotId]) done++;
      }
    }
    return { done, total };
  }, [days, doneMap]);

  return (
    <div className="section-stack">
      {/* Top Summary & Actions */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">
              <Calendar size={19} color="#4f46e5" /> Customizable Topper Roadmap · Daily Lecture-Aligned Execution
            </div>
            <div className="small muted" style={{ marginTop: 4 }}>
              Starts <strong>{cfg.startDate}</strong> at <strong>{cfg.startTimeIST} IST</strong> · Strict Rule: <strong>≤ 2 Modules Running Parallelly</strong> · {completedTotal.done}/{completedTotal.total} hourly blocks done
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ width: 250 }}
              placeholder="Search lecture, notes, book chapter..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="button"
              className={`btn ${showCustomizer ? 'btn-primary' : ''}`}
              onClick={() => setShowCustomizer((v) => !v)}
            >
              <Sliders size={15} /> {showCustomizer ? 'Hide Breakup Customizer' : 'Customize Modules & Breakup'}
            </button>
          </div>
        </div>

        <div className="pill-row" style={{ marginTop: 14 }}>
          <span className="tag tag-emerald">
            <Lock size={12} /> Max {MAX_PARALLEL_MODULES} Parallel Modules Enforced
          </span>
          <span className="tag tag-primary">Active Now: {activeModules.join(' + ')}</span>
          <span className="tag tag-sky">Weekday: {roadmap?.weekdayRule}</span>
          <span className="tag tag-amber">Weekend: {roadmap?.weekendRule}</span>
        </div>
      </div>

      {/* Customizable Module & Hourly Breakup Builder */}
      {showCustomizer && onUpdatePlannerConfig && (
        <div className="card planner-customizer">
          <div className="card-header" style={{ marginBottom: 18 }}>
            <div>
              <div className="card-title">
                <Sliders size={18} color="#4f46e5" /> Parallel Module Selector &amp; Hourly Breakup Settings
              </div>
              <div className="small muted" style={{ marginTop: 3 }}>
                Select 1 or 2 parallel modules below. Remaining modules auto-queue in your chosen order as soon as an active module finishes.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setGuardMsg('');
                onUpdatePlannerConfig(DEFAULT_PLANNER_CONFIG);
              }}
            >
              <RotateCcw size={13} /> Reset Default Breakup
            </button>
          </div>

          {guardMsg && (
            <div className="guard-banner">
              <Lock size={15} /> {guardMsg}
            </div>
          )}

          <div className="grid-2" style={{ gap: 22 }}>
            {/* Column 1: Active Parallel Modules (<=2) + Queue */}
            <div className="planner-box">
              <div className="planner-box-title">
                1. Active Parallel Modules ({activeModules.length}/{MAX_PARALLEL_MODULES} Selected)
              </div>
              <div className="module-grid-picker">
                {catalog.map((m) => {
                  const isActive = activeModules.includes(m.id);
                  const disabledAdd = !isActive && activeModules.length >= MAX_PARALLEL_MODULES;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`module-pick-btn ${isActive ? 'active' : ''} ${disabledAdd ? 'locked' : ''}`}
                      onClick={() => handleToggleActiveModule(m.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                        <span style={{ fontWeight: 700, fontSize: 13 }}>{m.label}</span>
                        <span className={`tag ${isActive ? 'tag-primary' : ''}`} style={{ fontSize: 11 }}>
                          {isActive ? `Slot ${activeModules.indexOf(m.id) + 1}` : `${m.totalUnits} units`}
                        </span>
                      </div>
                      <span className="small muted">{m.category} · {m.notesCount} aligned PDFs/chapters</span>
                    </button>
                  );
                })}
              </div>

              <div className="planner-box-title" style={{ marginTop: 20 }}>
                2. Upcoming Module Queue Order ({moduleQueue.length} Modules)
              </div>
              <div className="queue-list">
                {moduleQueue.slice(0, 10).map((modId, idx) => {
                  const mod = modMap.get(modId);
                  const isRunning = activeModules.includes(modId);
                  return (
                    <div key={modId} className="queue-row">
                      <span className="mono small" style={{ width: 24, color: 'var(--muted)' }}>#{idx + 1}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink)' }}>
                          {mod?.label || modId}
                        </div>
                        <div className="small muted">
                          {isRunning ? 'Currently Running Parallel' : `${mod?.totalUnits || 0} sessions queued`}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button type="button" className="btn btn-sm" onClick={() => handleMoveQueue(idx, -1)} disabled={idx === 0} title="Move Earlier">
                          <ArrowUp size={13} />
                        </button>
                        <button type="button" className="btn btn-sm" onClick={() => handleMoveQueue(idx, 1)} disabled={idx === moduleQueue.length - 1} title="Move Later">
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Column 2: Daily Hourly Breakup Config */}
            <div className="planner-box">
              <div className="planner-box-title">
                3. Daily Schedule &amp; Hourly Minutes Breakup
              </div>

              <div className="grid-2" style={{ gap: 12, marginBottom: 16 }}>
                <label className="form-field" style={{ marginBottom: 0 }}>
                  Start Date
                  <input
                    type="date"
                    className="input"
                    value={cfg.startDate}
                    onChange={(e) => onUpdatePlannerConfig({ ...cfg, startDate: e.target.value })}
                  />
                </label>
                <label className="form-field" style={{ marginBottom: 0 }}>
                  Daily Start Time (IST)
                  <input
                    type="time"
                    className="input"
                    value={cfg.startTimeIST}
                    onChange={(e) => onUpdatePlannerConfig({ ...cfg, startTimeIST: e.target.value })}
                  />
                </label>
              </div>

              <div className="breakup-subcard">
                <div className="breakup-subcard-head">
                  <span>Weekday Allocation (Mon–Fri)</span>
                  <span className="tag tag-sky">
                    Total {Number(cfg.weekdayBreakup.mod1LectureMin) + (activeModules.length > 1 ? Number(cfg.weekdayBreakup.mod2LectureMin) : 0) + Number(cfg.weekdayBreakup.notesRefMin) + Number(cfg.weekdayBreakup.testPyqMin)} min/day
                  </span>
                </div>
                <div className="grid-2" style={{ gap: 10 }}>
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    Slot 1 Lecture (min)
                    <input type="number" min="30" max="240" step="15" className="input"
                      value={cfg.weekdayBreakup.mod1LectureMin}
                      onChange={(e) => handleBreakupChange('weekdayBreakup', 'mod1LectureMin', e.target.value)} />
                  </label>
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    Slot 2 Lecture (min)
                    <input type="number" min="30" max="240" step="15" className="input"
                      disabled={activeModules.length < 2}
                      value={cfg.weekdayBreakup.mod2LectureMin}
                      onChange={(e) => handleBreakupChange('weekdayBreakup', 'mod2LectureMin', e.target.value)} />
                  </label>
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    Notes &amp; Ref Books (min)
                    <input type="number" min="20" max="180" step="15" className="input"
                      value={cfg.weekdayBreakup.notesRefMin}
                      onChange={(e) => handleBreakupChange('weekdayBreakup', 'notesRefMin', e.target.value)} />
                  </label>
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    Aligned Tests &amp; PYQs (min)
                    <input type="number" min="15" max="180" step="15" className="input"
                      value={cfg.weekdayBreakup.testPyqMin}
                      onChange={(e) => handleBreakupChange('weekdayBreakup', 'testPyqMin', e.target.value)} />
                  </label>
                </div>
              </div>

              <div className="breakup-subcard" style={{ marginTop: 14 }}>
                <div className="breakup-subcard-head">
                  <span>Weekend Intensive (Sat–Sun)</span>
                  <span className="tag tag-amber">
                    Total {Number(cfg.weekendBreakup.mod1LectureMin) + (activeModules.length > 1 ? Number(cfg.weekendBreakup.mod2LectureMin) : 0) + Number(cfg.weekendBreakup.notesRefMin) + Number(cfg.weekendBreakup.testPyqMin)} min/day
                  </span>
                </div>
                <div className="grid-2" style={{ gap: 10 }}>
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    Slot 1 Lecture (min)
                    <input type="number" min="30" max="240" step="15" className="input"
                      value={cfg.weekendBreakup.mod1LectureMin}
                      onChange={(e) => handleBreakupChange('weekendBreakup', 'mod1LectureMin', e.target.value)} />
                  </label>
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    Slot 2 Lecture (min)
                    <input type="number" min="30" max="240" step="15" className="input"
                      disabled={activeModules.length < 2}
                      value={cfg.weekendBreakup.mod2LectureMin}
                      onChange={(e) => handleBreakupChange('weekendBreakup', 'mod2LectureMin', e.target.value)} />
                  </label>
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    Notes &amp; Ref Books (min)
                    <input type="number" min="20" max="180" step="15" className="input"
                      value={cfg.weekendBreakup.notesRefMin}
                      onChange={(e) => handleBreakupChange('weekendBreakup', 'notesRefMin', e.target.value)} />
                  </label>
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    Aligned Tests &amp; PYQs (min)
                    <input type="number" min="15" max="180" step="15" className="input"
                      value={cfg.weekendBreakup.testPyqMin}
                      onChange={(e) => handleBreakupChange('weekendBreakup', 'testPyqMin', e.target.value)} />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Horizontal Day Selector Strip */}
      <div className="card" style={{ padding: '16px 22px' }}>
        <div className="day-strip">
          {filteredDays.slice(0, 60).map((d) => {
            const isSel = activeDay?.dayNum === d.dayNum;
            const dDone = (d.slots || []).filter((s) => doneMap[s.slotId]).length;
            const dTot = (d.slots || []).length;
            return (
              <button
                key={d.dayNum}
                type="button"
                className={`day-pill ${isSel ? 'active' : ''}`}
                onClick={() => setSelectedDayNum(d.dayNum)}
                style={{ minWidth: 86 }}
              >
                <span className="wd">Day {d.dayNum} · {d.weekday}</span>
                <span className="dt">{d.date.slice(5)}</span>
                <span style={{ fontSize: 10.5, opacity: 0.85 }}>{dDone}/{dTot}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Execution Timeline with 100% Aligned Notes, Ref Books & Tests */}
      {activeDay && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Clock size={18} color="#4f46e5" /> Day {activeDay.dayNum} ({activeDay.date}, {activeDay.weekday}) — {activeDay.totalMinutes} mins ({Math.round((activeDay.totalMinutes / 60) * 10) / 10}h)
              </div>
              <div className="pill-row" style={{ marginTop: 8 }}>
                <span className="tag tag-primary">
                  Active Parallel ({activeDay.parallelCount}/{MAX_PARALLEL_MODULES}): {(activeDay.activeModules || []).join(' + ')}
                </span>
                {(activeDay.microTopicIds || []).map((mt) => (
                  <button key={mt} type="button" className="tag tag-amber mono" style={{ cursor: 'pointer' }} onClick={() => onJumpToPyq?.(mt)}>
                    {mt} · Jump PYQs
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-sm" onClick={() => onTransferMissedDay?.(activeDay)}>
                <ArrowRightLeft size={14} /> Move Unfinished to Tasks
              </button>
            </div>
          </div>

          <div className="section-stack" style={{ marginTop: 16 }}>
            {(activeDay.slots || []).map((slot) => {
              const isDone = Boolean(doneMap[slot.slotId]);
              const classNotes = slot.classNotes || [];
              const refChapters = slot.refChapters || [];
              const matchingTests = slot.matchingTests || [];

              return (
                <div
                  key={slot.slotId}
                  className={`roadmap-slot-card ${isDone ? 'done' : ''}`}
                  style={{ borderLeft: `4px solid ${slot.barColor || '#4f46e5'}` }}
                >
                  <div className="roadmap-slot-head">
                    <button
                      type="button"
                      className={`task-check ${isDone ? 'done' : ''}`}
                      onClick={() => onToggleSlot?.(slot.slotId)}
                      title="Mark hourly block complete"
                    >
                      {isDone ? <CheckCircle2 size={16} color="#fff" /> : <Circle size={15} color="#94a3b8" />}
                    </button>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pill-row" style={{ marginBottom: 6 }}>
                        <span className="tag mono">{slot.timeRangeIST} ({slot.durationMin}m)</span>
                        <span className="tag tag-primary">{slot.hourLabel}</span>
                        <span className="tag">{slot.kind}</span>
                        {slot.microTopicId && <span className="tag tag-amber mono">{slot.microTopicId}</span>}
                      </div>
                      <h4 style={{ margin: '4px 0', fontSize: 16, lineHeight: 1.4, color: 'var(--ink)' }}>
                        {slot.title}
                      </h4>
                      {slot.unitDetail && (
                        <div className="small muted">{slot.unitDetail}</div>
                      )}
                      {slot.annotationSummary && (
                        <div className="small" style={{ marginTop: 6, color: 'var(--ink-secondary)', background: 'var(--bg)', padding: '6px 10px', borderRadius: 8 }}>
                          <strong>Handout / Transcript Scope:</strong> {slot.annotationSummary}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                      {slot.linkUrl && (
                        <a
                          href={slot.linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm btn-primary"
                        >
                          {slot.linkLabel || 'Open Lecture'}
                        </a>
                      )}
                      {slot.microTopicId && (
                        <button type="button" className="btn btn-sm" onClick={() => onJumpToPyq?.(slot.microTopicId)}>
                          <Target size={13} /> PYQs
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Attached Notes, Reference Chapters, Topper Value Additions & Tests (Collapsed by default) */}
                  {(classNotes.length > 0 || refChapters.length > 0 || (slot.topperValueAdditions || []).length > 0 || matchingTests.length > 0 || (slot.vivekMcqSampleIds || []).length > 0) && (
                    <CollapsibleSection
                      defaultOpen={false}
                      title={`Aligned Notes, Chapters, Tests & Topper Pointers (${classNotes.length} notes · ${refChapters.length} chapters · ${(slot.topperValueAdditions || []).length} topper · ${matchingTests.length} tests)`}
                      badge="Study Bundle"
                      bodyStyle={{ marginTop: 10, paddingTop: 10 }}
                    >
                      {/* Attached Sarrthi Class Notes / Handouts / Annotations PDFs */}
                      {classNotes.length > 0 && (
                        <div className="slot-resource-block" style={{ marginTop: 0 }}>
                          <div className="slot-resource-heading">
                            <FileText size={14} color="#4f46e5" /> Attached Class Notes, Handouts &amp; Annotations ({classNotes.length})
                          </div>
                          <div className="source-chip-grid">
                            {classNotes.map((n, ni) => (
                              <div key={n.id || ni} className="source-chip">
                                <button
                                  type="button"
                                  className="source-chip-main"
                                  onClick={() => onInspectSource?.(n)}
                                  title={n.coreSummary || n.title}
                                >
                                  <Sparkles size={13} color="#4f46e5" />
                                  <span>{n.title}</span>
                                  {n.pageCount ? <span className="small muted">({n.pageCount}p)</span> : null}
                                </button>
                                {docHref(n.offlineUrl, n.portalUrl) && (
                                  <a
                                    href={docHref(n.offlineUrl, n.portalUrl)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="source-chip-pdf"
                                    title="Open PDF directly"
                                  >
                                    PDF
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Attached Split Reference Book Chapters */}
                      {refChapters.length > 0 && (
                        <div className="slot-resource-block">
                          <div className="slot-resource-heading">
                            <BookOpen size={14} color="#059669" /> Aligned Split Reference Book Chapters &amp; Insights ({refChapters.length})
                          </div>
                          <div className="source-chip-grid">
                            {refChapters.map((c) => (
                              <div key={c.id} className="source-chip source-chip-ref">
                                <button
                                  type="button"
                                  className="source-chip-main"
                                  onClick={() => onInspectSource?.(c)}
                                  title={c.coreSummary || c.title}
                                >
                                  <Layers size={13} color="#059669" />
                                  <span>
                                    <strong>{c.bookTitle.split('—')[0].trim()}</strong> · Ch.{c.chNum}: {c.title}
                                  </span>
                                </button>
                                {docHref(c.offlineUrl, c.portalUrl) && (
                                  <a
                                    href={docHref(c.offlineUrl, c.portalUrl)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="source-chip-pdf"
                                    title="Open split chapter PDF"
                                  >
                                    PDF
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Topper Value Additions (Rank 1-10) */}
                      {(slot.topperValueAdditions || []).length > 0 && (
                        <div className="slot-resource-block">
                          <div className="slot-resource-heading">
                            <Award size={14} color="#7c3aed" /> Rank 1–10 Topper Value Additions &amp; Pointers ({slot.topperValueAdditions.length})
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {slot.topperValueAdditions.map((tv, tvi) => (
                              <div key={tv.id || tvi} style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: 12.5 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                                  <span><strong style={{ color: '#6d28d9' }}>{tv.topper}</strong> · {tv.title}</span>
                                  {docHref(tv.offlineUrl, tv.remoteUrl) && (
                                    <a href={docHref(tv.offlineUrl, tv.remoteUrl)} target="_blank" rel="noreferrer" className="source-chip-pdf">PDF</a>
                                  )}
                                </div>
                                <div style={{ color: 'var(--ink-secondary)', lineHeight: 1.5 }}>{tv.pointer}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Attached Matching Assignments / PYQ PDFs / Tests */}
                      {(matchingTests.length > 0 || (slot.vivekMcqSampleIds || []).length > 0) && (
                        <div className="slot-resource-block">
                          <div className="slot-resource-heading">
                            <Target size={14} color="#d97706" /> Aligned Sarrthi Assignments, PYQ Sheets &amp; Tests
                          </div>
                          <div className="source-chip-grid">
                            {matchingTests.map((t, ti) => (
                              <div key={t.id || ti} className="source-chip source-chip-test">
                                <button
                                  type="button"
                                  className="source-chip-main"
                                  onClick={() => onInspectSource?.(t)}
                                >
                                  <Target size={13} color="#d97706" />
                                  <span>{t.title}</span>
                                </button>
                                {docHref(t.offlineUrl, t.portalUrl) && (
                                  <a
                                    href={docHref(t.offlineUrl, t.portalUrl)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="source-chip-pdf"
                                  >
                                    PDF
                                  </a>
                                )}
                              </div>
                            ))}
                            {(slot.vivekMcqSampleIds || []).length > 0 && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => onJumpToPyq?.(slot.microTopicId)}
                              >
                                Vivek Singh 450 Economy MCQs ({slot.vivekMcqSampleIds.length} aligned) →
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </CollapsibleSection>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
