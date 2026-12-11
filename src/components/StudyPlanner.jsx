import React, { useState } from 'react';
import {
  Plus,
  CalendarClock,
  Download,
  Repeat,
  Sparkles,
  Check,
  FileUp,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  todayIST,
  fmtDate,
  isLate,
  isAtLimit,
  dayCapacity,
  plannedMinutes,
  exportICS,
  triggerDownload,
} from '../utils/scheduler';

export default function StudyPlanner({
  day,
  state,
  sarrthi,
  onToggleTask,
  onOpenTaskModal,
  onOpenRebalance,
  onOpenRevisionModal,
  onBuildTopperWeek,
  onScheduleBatchItem,
  onImportBackup,
}) {
  const [showBatchSchedule, setShowBatchSchedule] = useState(false);
  const [filterMode, setFilterMode] = useState('pending');
  const today = todayIST();

  const tasks = [...state.tasks]
    .filter((t) => {
      if (filterMode === 'pending') return !t.done;
      if (filterMode === 'done') return t.done;
      if (filterMode === 'overdue') return isLate(t, today) || isAtLimit(t, state.cap, today);
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const dates = [...new Set(tasks.map((t) => t.date))];
  const scheduleDates = Object.keys(sarrthi?.schedule || {})
    .sort()
    .filter((d) => (sarrthi.schedule[d] || []).length > 0);

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        onImportBackup(parsed);
      } catch {
        alert('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      {/* Action Toolbar */}
      <div className="card">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn btn-primary" onClick={() => onOpenTaskModal({ date: day })}>
            <Plus size={16} /> Add Study Block
          </button>
          <button className="btn" onClick={() => onBuildTopperWeek(day)}>
            <Sparkles size={16} color="#4f46e5" /> Build Topper Study Week
          </button>
          <button className="btn" onClick={onOpenRevisionModal}>
            <Repeat size={16} color="#059669" /> Schedule 1-7-21 Recall
          </button>
          <button className="btn" onClick={() => onOpenRebalance(day)}>
            <CalendarClock size={16} color="#d97706" /> Adjust Busy Day / Backlog
          </button>
          <button className="btn" onClick={() => exportICS(state.tasks)}>
            <Download size={16} /> Export Reminders (.ics)
          </button>
          <button
            className="btn"
            onClick={() => triggerDownload(`upsc-chakra-backup-${today}.json`, JSON.stringify(state, null, 2), 'application/json')}
          >
            Backup State (.json)
          </button>
          <label className="btn" style={{ cursor: 'pointer' }}>
            <FileUp size={16} /> Restore Backup
            <input type="file" accept=".json" onChange={handleImportFile} style={{ display: 'none' }} />
          </label>
        </div>
        <p style={{ fontSize: 12.5, marginTop: 10 }}>
          Export the <code>.ics</code> file into Apple/Google Calendar for automatic <strong>10-minute IST alerts</strong>. Re-export after any busy-day rebalance.
        </p>
      </div>

      {/* Collapsible Sarrthi Batch 7 160-Day Official Schedule */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: showBatchSchedule ? 14 : 0 }}>
          <div>
            <h3 className="card-title">
              Enrolled Course Timetable ({scheduleDates.length} active days · Aug 2026 – Jan 2027)
            </h3>
            <div className="meta-line">
              GS-3, GS-2, Essay, Society, Ethics, Write Smart, LAWS & Full-Length Tests · GS-1 targeted module unlocks post-Prelims 2027
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {sarrthi?.schedulePdfUrl && (
              <a className="btn btn-sm" href={sarrthi.schedulePdfUrl} target="_blank" rel="noopener noreferrer">
                Official PDF <ExternalLink size={13} />
              </a>
            )}
            <button className="btn btn-sm" onClick={() => setShowBatchSchedule(!showBatchSchedule)}>
              {showBatchSchedule ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              {showBatchSchedule ? 'Hide Schedule' : 'Browse 160 Days'}
            </button>
          </div>
        </div>

        {showBatchSchedule && (
          <div style={{ maxHeight: 380, overflowY: 'auto', marginTop: 8 }}>
            {scheduleDates.map((d) => (
              <div key={d} className="row-item">
                <div style={{ minWidth: 140 }}>
                  <strong>{fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(sarrthi.schedule[d] || []).map((sess, idx) => {
                    const ref = `schedule:${d}:${idx}`;
                    const planned = state.tasks.find((t) => t.ref === ref);
                    return (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13.5 }}>{sess}</span>
                        <button
                          className="btn btn-sm"
                          onClick={() => (planned ? onOpenTaskModal(planned) : onScheduleBatchItem(d, idx, sess))}
                        >
                          {planned ? `Planned (${fmtDate(planned.date)})` : '+ Plan Time'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Filter Tabs */}
      <div className="tabs">
        {[
          ['pending', `Pending (${state.tasks.filter((t) => !t.done).length})`],
          ['overdue', `Overdue / At Limit (${state.tasks.filter((t) => isLate(t, today) || isAtLimit(t, state.cap, today)).length})`],
          ['done', `Completed (${state.tasks.filter((t) => t.done).length})`],
          ['all', `All Blocks (${state.tasks.length})`],
        ].map(([k, label]) => (
          <button key={k} className={`tab-btn ${filterMode === k ? 'active' : ''}`} onClick={() => setFilterMode(k)}>
            {label}
          </button>
        ))}
      </div>

      {/* Date-grouped Blocks */}
      {dates.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36 }}>
          <h3 style={{ marginBottom: 6 }}>No study blocks in this view</h3>
          <p style={{ fontSize: 13.5 }}>
            Click <strong>Build Topper Study Week</strong> above or schedule directly from the Syllabus Matrix, Course Catalogue, or 2027 Predictor.
          </p>
        </div>
      ) : (
        dates.map((d) => {
          const dayList = tasks.filter((t) => t.date === d);
          const pMin = plannedMinutes(state.tasks, d);
          const cMin = dayCapacity(state, d);
          return (
            <section key={d} className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">
                    {fmtDate(d, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    {d === today && <span className="tag tag-primary">Today</span>}
                    {d < today && <span className="tag tag-amber">Past Date</span>}
                  </h3>
                  <div className="meta-line">
                    {pMin} pending min of {cMin} min capacity
                    {state.meetings?.[d] && ` · Meeting blocked`}
                  </div>
                </div>
                <button className="btn btn-sm" onClick={() => onOpenRebalance(d)}>
                  Rebalance Day
                </button>
              </div>
              {dayList.map((t) => (
                <div key={t.id} className="row-item">
                  <div className="row-left">
                    <button
                      className={`check-btn ${t.done ? 'done' : ''}`}
                      onClick={() => onToggleTask(t.id)}
                    >
                      {t.done && <Check size={14} />}
                    </button>
                    <div>
                      <div className={`task-title ${t.done ? 'done' : ''}`}>{t.title}</div>
                      <div className="meta-line">
                        <span>{t.time} IST</span>
                        <span>{t.min} min</span>
                        <span>Due {fmtDate(t.due)}</span>
                        {t.first && t.first !== t.date && <span className="tag tag-sky">Originally {fmtDate(t.first)}</span>}
                        {isAtLimit(t, state.cap, today) && <span className="tag tag-rose">At {state.cap}d Limit</span>}
                      </div>
                    </div>
                  </div>
                  <button className="btn btn-sm" onClick={() => onOpenTaskModal(t)}>
                    Edit
                  </button>
                </div>
              ))}
            </section>
          );
        })
      )}
    </div>
  );
}
