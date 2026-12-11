import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  BookOpen,
  ExternalLink,
  Calendar,
  Flame,
  ArrowRightCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { fmtDate } from '../utils/scheduler';

export default function RoadmapView({
  roadmap,
  state,
  onToggleSlot,
  onJumpToPyq,
  onTransferMissedDay,
}) {
  const days = roadmap?.days || [];
  const roadmapDone = state.roadmapDone || {};

  const [selectedDayNum, setSelectedDayNum] = useState(1);
  const [phaseFilter, setPhaseFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const phases = useMemo(
    () => Array.from(new Set(days.map((d) => d.phase).filter(Boolean))),
    [days]
  );

  const filteredDays = useMemo(() => {
    const q = search.trim().toLowerCase();
    return days.filter((d) => {
      if (phaseFilter !== 'ALL' && d.phase !== phaseFilter) return false;
      if (!q) return true;
      return (
        String(d.dayNum).includes(q) ||
        d.date.includes(q) ||
        d.phase.toLowerCase().includes(q) ||
        (d.slots || []).some(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.subject.toLowerCase().includes(q) ||
            (s.bookChapters || []).some((ch) => ch.toLowerCase().includes(q))
        )
      );
    });
  }, [days, phaseFilter, search]);

  const activeDay = useMemo(() => {
    return (
      filteredDays.find((d) => d.dayNum === selectedDayNum) ||
      days.find((d) => d.dayNum === selectedDayNum) ||
      filteredDays[0] ||
      days[0]
    );
  }, [days, filteredDays, selectedDayNum]);

  const stats = useMemo(() => {
    let totalSlots = 0;
    let completedSlots = 0;
    let totalHours = 0;
    let doneHours = 0;
    for (const d of days) {
      for (const s of d.slots || []) {
        totalSlots += 1;
        totalHours += (s.durationMin || 0) / 60;
        if (roadmapDone[s.slotId]) {
          completedSlots += 1;
          doneHours += (s.durationMin || 0) / 60;
        }
      }
    }
    return {
      totalSlots,
      completedSlots,
      pct: totalSlots ? Math.round((completedSlots / totalSlots) * 100) : 0,
      totalHours: Math.round(totalHours),
      doneHours: Number(doneHours.toFixed(1)),
    };
  }, [days, roadmapDone]);

  const activeDayDoneCount = useMemo(() => {
    if (!activeDay) return 0;
    return (activeDay.slots || []).filter((s) => roadmapDone[s.slotId]).length;
  }, [activeDay, roadmapDone]);

  if (!activeDay) return null;

  const weekStartIdx = Math.max(0, Math.floor((activeDay.dayNum - 1) / 7) * 7);
  const weekDays = days.slice(weekStartIdx, weekStartIdx + 7);

  return (
    <div className="stack">
      <div className="hero-card">
        <div className="hero-eyebrow">
          Topper Strategy Hourly Blueprint · Independent of Batch Timetable
        </div>
        <h2 className="hero-title">
          Day 1 Starts Tomorrow ({fmtDate(roadmap.startDate, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}) · {roadmap.totalDays}-Day Dual-Subject Cycle
        </h2>
        <div className="hero-meta">
          <strong>Weekday Rule:</strong> {roadmap.weekdayRule} &nbsp;·&nbsp;{' '}
          <strong>Weekend Multiplier:</strong> {roadmap.weekendRule}
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}>
            {stats.completedSlots} / {stats.totalSlots} Hourly Blocks Done ({stats.pct}%)
          </span>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}>
            {stats.doneHours}h / {stats.totalHours}h Completed
          </span>
          <button
            className="btn btn-sm"
            style={{ background: '#fff', color: '#312e81', borderColor: '#fff' }}
            onClick={() => setSelectedDayNum(1)}
          >
            Jump to Day 1 (Tomorrow)
          </button>
        </div>
      </div>

      {/* Filters & Jump Controls */}
      <div className="card">
        <div className="filter-bar" style={{ marginBottom: 14 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--muted)' }} />
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Search Day #, Subject, Laxmikanth chapter, Spectrum chapter..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            value={phaseFilter}
            onChange={(e) => {
              setPhaseFilter(e.target.value);
              const first = days.find((d) => e.target.value === 'ALL' || d.phase === e.target.value);
              if (first) setSelectedDayNum(first.dayNum);
            }}
          >
            <option value="ALL">All Topper Phases ({days.length} Days)</option>
            {phases.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            className="select"
            value={activeDay.dayNum}
            onChange={(e) => setSelectedDayNum(Number(e.target.value))}
          >
            {filteredDays.map((d) => (
              <option key={d.dayNum} value={d.dayNum}>
                Day {d.dayNum} · {fmtDate(d.date, { month: 'short', day: 'numeric' })} ({d.weekday}) {d.isWeekend ? '· 1.5x' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* 7-Day Week Ribbon */}
        <div className="week-strip" style={{ marginBottom: 0 }}>
          {weekDays.map((d) => {
            const doneSlots = (d.slots || []).filter((s) => roadmapDone[s.slotId]).length;
            const totalSlots = (d.slots || []).length;
            const allDone = totalSlots > 0 && doneSlots === totalSlots;
            return (
              <button
                key={d.dayNum}
                className={`day-pill ${activeDay.dayNum === d.dayNum ? 'active' : ''}`}
                onClick={() => setSelectedDayNum(d.dayNum)}
              >
                <span className="wd">
                  D{d.dayNum} · {d.weekday} {d.isWeekend ? '1.5x' : ''}
                </span>
                <span className="dt">{fmtDate(d.date, { day: 'numeric', month: 'short' })}</span>
                <span style={{ fontSize: 11, opacity: 0.85 }}>
                  {Math.round(d.totalMinutes / 60)}h · {doneSlots}/{totalSlots}
                </span>
                {allDone && <span className="dot" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Hourly Activity Bar & Breakdown */}
      <div className="card">
        <div className="card-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <span className="tag tag-primary">Day {activeDay.dayNum}</span>
              <span className={`tag ${activeDay.isWeekend ? 'tag-amber' : 'tag-sky'}`}>
                {activeDay.weekday} · {activeDay.isWeekend ? 'Weekend 1.5x (4.5h Lecture + 1.5h Ref Book & PYQ)' : 'Weekday (3h Lecture + 1h Ref Book & PYQ)'}
              </span>
              <span className="tag tag-emerald">
                {activeDayDoneCount}/{(activeDay.slots || []).length} Completed
              </span>
            </div>
            <h3 style={{ fontSize: 19, fontWeight: 800, marginTop: 6 }}>
              {fmtDate(activeDay.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} — {activeDay.phase}
            </h3>
          </div>
          <button
            className="btn btn-warn btn-sm"
            onClick={() => onTransferMissedDay?.(activeDay)}
            title="Transfer pending slots from this day to Study Planner backlog"
          >
            <ArrowRightCircle size={14} /> Transfer Missed Slots to Backlog
          </button>
        </div>

        {/* Multi-segment Proportional Activity Bar */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>
            <span>
              Hourly Activity Split ({activeDay.lectureMinutes}m Lectures + {activeDay.refMinutes}m Reference Book & PYQ ={' '}
              <strong>{activeDay.totalMinutes} mins / {(activeDay.totalMinutes / 60).toFixed(0)} hrs</strong>)
            </span>
            <span>
              {Math.round((activeDayDoneCount / Math.max(1, (activeDay.slots || []).length)) * 100)}% Done
            </span>
          </div>
          <div className="activity-bar-wrap">
            {(activeDay.slots || []).map((slot) => {
              const isDone = Boolean(roadmapDone[slot.slotId]);
              const pctWidth = ((slot.durationMin || 60) / Math.max(1, activeDay.totalMinutes)) * 100;
              return (
                <div
                  key={slot.slotId}
                  className="activity-seg"
                  style={{
                    width: `${pctWidth}%`,
                    background: isDone ? '#10b981' : slot.barColor || '#4f46e5',
                    opacity: isDone ? 1 : 0.78,
                  }}
                  title={`${slot.timeRangeIST} · ${slot.subject} (${slot.durationMin}m)`}
                />
              );
            })}
          </div>
        </div>

        {/* Hour-by-Hour Cards */}
        <div className="stack">
          {(activeDay.slots || []).map((slot) => {
            const done = Boolean(roadmapDone[slot.slotId]);
            const isInternalPyq = String(slot.linkUrl || '').startsWith('#pyq:');
            return (
              <div key={slot.slotId} className={`timeline-slot ${done ? 'done' : ''}`}>
                <div className="row-left">
                  <button
                    className={`check-btn ${done ? 'done' : ''}`}
                    onClick={() => onToggleSlot(slot.slotId)}
                    aria-label={`Mark ${slot.slotId} complete`}
                  >
                    {done && <Check size={14} />}
                  </button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>
                      <span
                        className="tag"
                        style={{
                          background: `${slot.barColor || '#4f46e5'}18`,
                          color: slot.barColor || '#4f46e5',
                          borderColor: `${slot.barColor || '#4f46e5'}44`,
                        }}
                      >
                        <Clock size={12} /> {slot.timeRangeIST} ({slot.durationMin}m)
                      </span>
                      <span className="tag">{slot.hourLabel}</span>
                      <span className="tag tag-sky">{slot.subject}</span>
                      <span className="tag">{slot.microTopicId}</span>
                    </div>

                    <div className={`task-title ${done ? 'done' : ''}`} style={{ fontSize: 15 }}>
                      {slot.title}
                    </div>

                    {Array.isArray(slot.bookChapters) && slot.bookChapters.length > 0 && (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                        {slot.bookChapters.map((ch, idx) => (
                          <span key={idx} className="tag tag-emerald">
                            <BookOpen size={12} /> {ch}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  {isInternalPyq ? (
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => onJumpToPyq(slot.linkUrl.replace('#pyq:', ''))}
                    >
                      <Flame size={14} /> {slot.linkLabel || 'Practice PYQs'}
                    </button>
                  ) : slot.linkUrl ? (
                    <a
                      href={slot.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm"
                    >
                      <ExternalLink size={14} /> {slot.linkLabel || 'Open Resource'}
                    </a>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Matching Days Search Results Quick Grid (if searching) */}
      {(search.trim() || phaseFilter !== 'ALL') && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Sparkles size={17} /> Matching Schedule Days ({filteredDays.length})
            </h3>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {filteredDays.slice(0, 36).map((d) => (
              <button
                key={d.dayNum}
                className={`btn btn-sm ${d.dayNum === activeDay.dayNum ? 'btn-primary' : ''}`}
                onClick={() => setSelectedDayNum(d.dayNum)}
              >
                Day {d.dayNum} · {fmtDate(d.date, { month: 'short', day: 'numeric' })} ({d.weekday})
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
