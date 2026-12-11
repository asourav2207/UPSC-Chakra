import React, { useState } from 'react';
import { X, AlertTriangle, Calendar, Clock } from 'lucide-react';
import {
  shiftDate,
  dayCapacity,
  minuteOfDay,
  todayIST,
} from '../utils/scheduler';

export function ModalShell({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
        <div className="card-header" style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 19 }}>{title}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function TaskModal({ initial, day, state, onSave, onDelete, onClose }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [date, setDate] = useState(initial?.date || day || todayIST());
  const [min, setMin] = useState(initial?.min || 60);
  const [due, setDue] = useState(initial?.due || shiftDate(day || todayIST(), state.cap));
  const [time, setTime] = useState(initial?.time || state.time || '08:00');
  const [err, setErr] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return setErr('Enter an action title.');
    if (date > due) return setErr('Latest completion date must be on or after the study date.');
    onSave({
      ...(initial || {}),
      title: title.trim(),
      date,
      min: Number(min),
      due,
      time,
      ref: initial?.ref || '',
    });
    onClose();
  };

  return (
    <ModalShell title={initial?.id ? 'Edit Study Block' : 'Schedule Study Block'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <label className="form-field">
          Action / Topic
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Polity Lecture 14 + Laxmikanth Parliament"
            required
            maxLength={240}
          />
        </label>
        <div className="grid-2">
          <label className="form-field">
            Study Date
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="form-field">
            Duration (Minutes)
            <input
              className="input"
              type="number"
              min={5}
              max={1440}
              value={min}
              onChange={(e) => setMin(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="grid-2">
          <label className="form-field">
            Latest Completion Limit
            <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} required />
          </label>
          <label className="form-field">
            Reminder Time (IST)
            <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </label>
        </div>
        {err && (
          <div className="tag tag-rose" style={{ marginBottom: 10 }}>
            <AlertTriangle size={14} /> {err}
          </div>
        )}
        <div className="modal-actions">
          {initial?.id && (
            <button
              type="button"
              className="btn btn-warn"
              style={{ marginRight: 'auto' }}
              onClick={() => {
                onDelete(initial.id);
                onClose();
              }}
            >
              Delete
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save Block
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function RebalanceModal({ day, state, onRebalance, onClose }) {
  const [date, setDate] = useState(day || todayIST());
  const [min, setMin] = useState(dayCapacity(state, day || todayIST()));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [err, setErr] = useState('');

  const pendingOnDay = state.tasks.filter((t) => !t.done && (t.date === date || t.date < todayIST()));

  const submit = (e) => {
    e.preventDefault();
    if (Boolean(from) !== Boolean(to) || (from && from >= to)) {
      return setErr('Enter both meeting start and end times, with end after start.');
    }
    const mtg = from ? [minuteOfDay(from), minuteOfDay(to)] : null;
    onRebalance(date, Number(min), mtg);
    onClose();
  };

  return (
    <ModalShell title="Flexible Busy-Day & Backlog Transfer" onClose={onClose}>
      <p style={{ fontSize: 13, marginBottom: 14 }}>
        Had a busy day, unexpected meetings, or missed routine? Reduce available minutes below and UPSC Chakra will
        transfer <strong>{pendingOnDay.length} pending/overdue blocks</strong> into future slots strictly within your{' '}
        <strong>{state.cap}-day carry-over cap</strong>.
      </p>
      <form onSubmit={submit}>
        <div className="grid-2">
          <label className="form-field">
            Affected Date
            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setMin(dayCapacity(state, e.target.value));
              }}
              required
            />
          </label>
          <label className="form-field">
            Available Study Minutes
            <input
              className="input"
              type="number"
              min={0}
              max={1440}
              value={min}
              onChange={(e) => setMin(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="grid-2">
          <label className="form-field">
            Blocked Meeting Start (IST, optional)
            <input className="input" type="time" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="form-field">
            Blocked Meeting End (IST, optional)
            <input className="input" type="time" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          <button type="button" className="btn btn-sm" onClick={() => setMin(0)}>
            Zero Study Day (0m)
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setMin(90)}>
            Busy Office Day (90m)
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setMin(state.capacity)}>
            Reset Default ({state.capacity}m)
          </button>
        </div>
        {err && (
          <div className="tag tag-rose" style={{ marginBottom: 10 }}>
            {err}
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Transfer & Rebalance Plan
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function SettingsModal({ state, onSave, onClose }) {
  const [capacity, setCapacity] = useState(state.capacity);
  const [cap, setCap] = useState(state.cap);
  const [target, setTarget] = useState(state.target || '2027-05-24');
  const [time, setTime] = useState(state.time || '08:00');

  const submit = (e) => {
    e.preventDefault();
    onSave({ capacity: Number(capacity), cap: Number(cap), target, time });
    onClose();
  };

  return (
    <ModalShell title="Study Routine & Guardrail Settings" onClose={onClose}>
      <form onSubmit={submit}>
        <label className="form-field">
          Default Daily Study Capacity (Minutes)
          <input
            className="input"
            type="number"
            min={30}
            max={960}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            required
          />
        </label>
        <label className="form-field">
          Maximum Backlog Carry-Over Limit (Days)
          <input
            className="input"
            type="number"
            min={0}
            max={30}
            value={cap}
            onChange={(e) => setCap(e.target.value)}
            required
          />
          <small style={{ fontWeight: 400, color: 'var(--muted)' }}>
            Any task delayed beyond {cap} days triggers an immediate At-Limit guardrail alert so backlog never snowballs.
          </small>
        </label>
        <div className="grid-2">
          <label className="form-field">
            Target Prelims / Exam Date
            <input className="input" type="date" value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
          <label className="form-field">
            Default Reminder Time (IST)
            <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </label>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save Guardrails
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function SpacedRevisionModal({ day, onAddSeries, onClose }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(day || todayIST());
  const [min, setMin] = useState(25);

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddSeries(title.trim(), date, Number(min));
    onClose();
  };

  return (
    <ModalShell title="Schedule Topper 1-7-21 Spaced Revision" onClose={onClose}>
      <p style={{ fontSize: 13, marginBottom: 14 }}>
        Creates three active-recall sessions at <strong>Day +1</strong>, <strong>Day +7</strong>, and{' '}
        <strong>Day +21</strong> to lock core static topics into long-term memory.
      </p>
      <form onSubmit={submit}>
        <label className="form-field">
          Topic / Chapter Name
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Parliament Motions & Bills (Laxmikanth)"
            required
          />
        </label>
        <div className="grid-2">
          <label className="form-field">
            First Reading Date
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="form-field">
            Minutes per Recall Session
            <input
              className="input"
              type="number"
              min={10}
              max={180}
              value={min}
              onChange={(e) => setMin(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Create 3 Recall Blocks
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function AttemptModal({ question, currentRating, onSave, onClose }) {
  const [rating, setRating] = useState(currentRating || 'Effortful');
  return (
    <ModalShell title="Log Timed PYQ Attempt" onClose={onClose}>
      <div className="meta-line" style={{ marginBottom: 8 }}>
        <span className="tag tag-primary">{question.year}</span>
        <span className="tag">{question.paper}</span>
        <span className="tag">{question.subject}</span>
        <span className="tag">{question.marks} marks</span>
      </div>
      <p style={{ fontSize: 13.5, color: 'var(--ink)', maxHeight: 220, overflowY: 'auto', background: 'var(--surface-subtle)', padding: 12, borderRadius: 8 }}>
        {question.question}
      </p>
      <div className="form-field" style={{ marginTop: 14 }}>
        Recall & Accuracy Assessment
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          {['Comfortable', 'Effortful', 'Revisit'].map((opt) => (
            <button
              key={opt}
              type="button"
              className={`btn ${rating === opt ? 'btn-primary' : ''}`}
              onClick={() => setRating(opt)}
            >
              {opt}
            </button>
          ))}
        </div>
        <small style={{ fontWeight: 400, color: 'var(--muted)', marginTop: 4 }}>
          Items marked <strong>Revisit</strong> automatically enter your Weak Topic Revision Queue.
        </small>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            onSave(question.id, rating);
            onClose();
          }}
        >
          Log Attempt
        </button>
      </div>
    </ModalShell>
  );
}
