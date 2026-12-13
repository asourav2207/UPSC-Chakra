import React from 'react';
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
} from 'lucide-react';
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

export default function StudyDesk({
  day,
  setDay,
  state,
  sarrthi,
  syllabus,
  roadmap,
  referenceBooks,
  vivekMcqs,
  questionsCount,
  onToggleTask,
  onOpenTaskModal,
  onOpenRebalance,
  onNavigate,
  onScheduleBatchItem,
  onInspectSource,
  onJumpToPyq,
}) {
  const today = todayIST();
  const dow = (new Date(day + 'T12:00Z').getUTCDay() + 6) % 7;
  const weekStart = shiftDate(day, -dow);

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

  const batchSessions = sarrthi?.schedule?.[day] || [];
  const daysToTarget = state.target ? daysBetween(today, state.target) : null;

  const syllabusPct = Math.round(
    syllabus.microTopics.reduce((acc, m) => acc + computeMicroTopicCoverage(m, state).overall, 0) /
      Math.max(1, syllabus.microTopics.length)
  );
  const activeRoadmapDay = roadmap?.days?.find((d) => d.date === day) || roadmap?.days?.[0];
  const sarrthiPct = Math.round(
    (100 * state.completedSarrthi.length) / Math.max(1, sarrthi?.items?.length || 914)
  );
  const pyqDone = Object.keys(state.attempts || {}).length;
  const revisitCount = Object.values(state.attempts || {}).filter((v) => v === 'Revisit').length;

  let actionDirective = 'Plan a high-yield study block or import a foundation course session to build momentum.';
  if (atLimitList.length > 0) {
    actionDirective = `${atLimitList.length} block(s) hit your ${state.cap}-day carry-over guardrail. Rebalance capacity or rescope immediately.`;
  } else if (overdueList.length > 0) {
    actionDirective = `${overdueList.length} overdue block(s) detected. Use "Busy Day Transfer" to redistribute cleanly without exceeding your limit.`;
  } else if (nextTask) {
    actionDirective = `Protect ${nextTask.min} mins at ${nextTask.time} IST for "${nextTask.title}" (due ${fmtDate(nextTask.due)}).`;
  } else if (batchSessions.length > 0) {
    actionDirective = `Today has ${batchSessions.length} scheduled course batch session(s). Lock their study times into your routine.`;
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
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

      {/* Hero Next Action Card */}
      <div className="hero-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ maxWidth: 680 }}>
            <div className="hero-eyebrow">
              {day === today ? 'TODAY’S ACTIVE PRIORITY' : `PLANNING FOR ${fmtDate(day, { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase()}`}
            </div>
            <h2 className="hero-title">
              {nextTask?.title || batchSessions[0] || 'Schedule your next high-yield UPSC block'}
            </h2>
            <p className="hero-meta">
              {nextTask
                ? `${nextTask.time} IST · ${nextTask.min} min · Carry-over deadline ${fmtDate(nextTask.due)}`
                : batchSessions.length
                ? `Scheduled on Foundation Batch Timetable · Add to your personal desk with IST reminder`
                : 'Pick a micro-syllabus topic, course lecture, or 2027 high-probability PYQ drill.'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {nextTask ? (
                <button
                  className="btn btn-emerald"
                  onClick={() => onToggleTask(nextTask.id)}
                >
                  <Check size={16} /> Mark Complete
                </button>
              ) : batchSessions.length ? (
                <button
                  className="btn"
                  style={{ background: '#fde68a', borderColor: '#fde68a', color: '#1e1b4b' }}
                  onClick={() => onScheduleBatchItem(day, 0, batchSessions[0])}
                >
                  <Plus size={16} /> Plan Batch Session
                </button>
              ) : (
                <button
                  className="btn"
                  style={{ background: '#fde68a', borderColor: '#fde68a', color: '#1e1b4b' }}
                  onClick={() => onNavigate('Syllabus')}
                >
                  <BookOpen size={16} /> Pick Micro-Topic
                </button>
              )}
              <button
                className="btn"
                style={{ background: 'rgba(255,255,255,0.14)', borderColor: 'rgba(255,255,255,0.28)', color: '#fff' }}
                onClick={() => onOpenRebalance(day)}
              >
                <CalendarClock size={16} /> Busy Day / Transfer Backlog
              </button>
            </div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 12,
              padding: '14px 18px',
              minWidth: 185,
            }}
          >
            <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: '#c7d2fe' }}>TARGET COUNTDOWN</div>
            <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', marginTop: 2 }}>
              {daysToTarget !== null ? `${daysToTarget}d` : '—'}
            </div>
            <div style={{ fontSize: 12, color: '#e0e7ff' }}>
              {state.target ? `Target: ${fmtDate(state.target, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Set exam target in settings'}
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI Metrics */}
      <div className="grid-4">
        <div className="stat-tile">
          <div className="stat-label">
            <span>Micro-Syllabus Covered</span>
            <Target size={15} color="#4f46e5" />
          </div>
          <div className="stat-val">{syllabusPct}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${syllabusPct}%` }} />
          </div>
          <div className="stat-sub">
            {state.masteredMicroTopics.length} / {syllabus.microTopics.length} micro-topics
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
            {state.completedSarrthi.length} / {sarrthi?.items?.length || 914} aligned resources
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <span>30-Yr PYQs Practiced</span>
            <Flame size={15} color="#d97706" />
          </div>
          <div className="stat-val">{pyqDone}</div>
          <div className="stat-sub">
            {revisitCount} flagged in Revisit Queue · {questionsCount.toLocaleString()} total PYQs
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

      {/* Main 2-Column Workspace */}
      <div className="grid-main">
        {/* Left: Day Plan & Sarrthi Timetable */}
        <div className="stack">
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Daily Routine & Action Items</h3>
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
                No personal study blocks on {fmtDate(day)} yet. Add one or import from your Batch 7 timetable below.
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
          </section>

          {/* Foundation Batch Timetable for Selected Day */}
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Foundation Batch Timetable · {fmtDate(day)}</h3>
                <div className="meta-line">Scheduled classes from enrolled foundation calendar</div>
              </div>
              <button className="btn btn-sm" onClick={() => onNavigate('Sarrthi')}>
                Full Catalogue <ArrowRight size={14} />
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
          </section>
        </div>

        {/* Right: Actionable Insights & Quick Nav */}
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
            </div>
          </section>

          {overdueList.length > 0 && (
            <section className="card">
              <div className="card-header">
                <h3 className="card-title">Overdue & Carry-Over Queue</h3>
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

          <section className="card">
            <div className="card-header">
              <h3 className="card-title">Topper Daily Guardrails</h3>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--ink-secondary)', display: 'grid', gap: 8 }}>
              <li><strong>Sunday Loop:</strong> Reserve Sundays for revising Mon–Sat static & error logs.</li>
              <li><strong>PYQ Anchor:</strong> Solve 5 linked Prelims or 1 Mains PYQ after every video lecture.</li>
              <li><strong>CSAT Shield:</strong> Never skip CSAT—drill 15 mins of Number System/RC every alternate day.</li>
            </ul>
          </section>

          {activeRoadmapDay && (() => {
            const slots = activeRoadmapDay.slots || [];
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
              <section className="card" style={{ borderColor: 'var(--primary-border)' }}>
                <div className="card-header" style={{ marginBottom: 10 }}>
                  <div>
                    <h3 className="card-title">Day {activeRoadmapDay.dayNum} · Recommended Lecture &amp; Notes Bundle</h3>
                    <div className="small muted" style={{ marginTop: 3 }}>
                      Parallel Modules ({activeRoadmapDay.parallelCount || 2}/2 max): {(activeRoadmapDay.activeModules || []).join(' + ')}
                    </div>
                  </div>
                  <span className="tag tag-primary">{Math.round((activeRoadmapDay.totalMinutes / 60) * 10) / 10} hrs</span>
                </div>

                <div className="stack" style={{ gap: 8, marginBottom: 14 }}>
                  {slots.map((s) => (
                    <div key={s.slotId} style={{ fontSize: 13, padding: '10px 12px', background: 'var(--bg)', borderRadius: 10, borderLeft: `3px solid ${s.barColor || '#4f46e5'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <strong>{s.timeRangeIST} · {s.subject}</strong>
                        <span className="mono small" style={{ color: 'var(--muted)' }}>{s.microTopicId}</span>
                      </div>
                      <div style={{ color: 'var(--ink-secondary)', marginTop: 3 }}>{s.title}</div>
                    </div>
                  ))}
                </div>

                {dayNotes.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div className="small" style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 6 }}>
                      Attached Class Notes, Handouts &amp; Annotations ({dayNotes.length})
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
                  <div style={{ marginBottom: 12 }}>
                    <div className="small" style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 6 }}>
                      Aligned Reference Book Chapters ({dayRefs.length})
                    </div>
                    <div className="pill-row">
                      {dayRefs.slice(0, 6).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="tag tag-emerald"
                          style={{ cursor: 'pointer' }}
                          onClick={() => (onInspectSource ? onInspectSource(c) : window.open(c.offlineUrl, '_blank'))}
                        >
                          {c.bookTitle.split('—')[0].trim()} · Ch.{c.chNum}: {c.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {dayTests.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div className="small" style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 6 }}>
                      Matched Assignments &amp; PYQ Sheets ({dayTests.length})
                    </div>
                    <div className="pill-row">
                      {dayTests.slice(0, 4).map((t, ti) => (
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
                  <div style={{ marginBottom: 12 }}>
                    <div className="small" style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 6 }}>
                      Rank 1–10 Topper Value Additions ({dayToppers.length})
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

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary btn-sm" onClick={() => onNavigate('Roadmap')}>
                    Customize Hourly Roadmap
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
        </div>
      </div>
    </div>
  );
}
