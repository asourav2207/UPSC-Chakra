import React, { useState, useMemo } from 'react';
import { TrendingUp, Sparkles, CalendarPlus, ShieldCheck, AlertCircle } from 'lucide-react';

export default function InsightsPredictor({
  analytics,
  questions,
  state,
  onSchedule,
  onDrillPyqs,
}) {
  const [paperFilter, setPaperFilter] = useState('All');
  const papers = ['All', 'Prelims GS', 'CSAT', 'GS 1', 'GS 2', 'GS 3', 'GS 4', 'Essay'];

  const predictions = useMemo(() => {
    return analytics.predictions2027.filter((p) => paperFilter === 'All' || p.paper === paperFilter);
  }, [analytics.predictions2027, paperFilter]);

  const revisitList = useMemo(() => {
    return Object.entries(state.attempts || {})
      .filter(([, rating]) => rating === 'Revisit')
      .map(([id]) => questions[Number(id)])
      .filter(Boolean);
  }, [state.attempts, questions]);

  // SVG chart dimensions for 30-Year Progression
  const prog = analytics.progressionByYear;
  const W = 760, H = 210, PAD = 38;
  const toX = (i) => PAD + (i / Math.max(1, prog.length - 1)) * (W - PAD * 2);
  const diffPoints = prog.map((d, i) => `${toX(i)},${H - PAD - ((d.avgDifficulty - 1) / 3) * (H - PAD * 2)}`).join(' ');
  const complexPoints = prog.map((d, i) => `${toX(i)},${H - PAD - (d.complexMcqPct / 100) * (H - PAD * 2)}`).join(' ');

  return (
    <div className="stack" style={{ gap: 18 }}>
      {/* Predictor Engine Hero */}
      <section className="hero-card" style={{ background: 'linear-gradient(125deg, #311042 0%, #4c1d95 52%, #6d28d9 100%)' }}>
        <div className="hero-eyebrow">30-YEAR PROGRESSION & NEXT-YEAR INSIGHT AGENT</div>
        <h2 className="hero-title">2027 UPSC Question Forecasting & Difficulty Trend Engine</h2>
        <p className="hero-meta">
          Trained on all {questions.length.toLocaleString()} PYQs (1997–2026) combining exponential recency momentum, cycle-gap periodicity, and question-archetype drift (Pair-Matching, Statement-Assertion, Philosophical Essays, Data Sufficiency CSAT).
        </p>
      </section>

      {/* 30-Year SVG Progression Chart + Backtest Validation */}
      <div className="grid-main">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <TrendingUp size={17} color="#4f46e5" /> 30-Year Difficulty & Question Archetype Progression (1997–2026)
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 500, height: 210 }}>
              {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                const y = PAD + t * (H - PAD * 2);
                const diffLabel = (4.0 - t * 3.0).toFixed(1);
                const pctLabel = `${Math.round((1 - t) * 100)}%`;
                return (
                  <g key={idx}>
                    <line x1={PAD} x2={W - PAD} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
                    <text x={PAD - 6} y={y + 3} fontSize="10" fill="#4f46e5" textAnchor="end">{diffLabel}</text>
                    <text x={W - PAD + 6} y={y + 3} fontSize="10" fill="#e11d48" textAnchor="start">{pctLabel}</text>
                  </g>
                );
              })}
              <polyline fill="none" stroke="#4f46e5" strokeWidth="2.8" points={diffPoints} />
              <polyline fill="none" stroke="#e11d48" strokeWidth="2.4" strokeDasharray="5 3" points={complexPoints} />
              {prog.filter((_, i) => i % 5 === 0 || i === prog.length - 1).map((d) => {
                const idx = prog.indexOf(d);
                return (
                  <text key={d.year} x={toX(idx)} y={H - 6} fontSize="10.5" fill="#64748b" textAnchor="middle">
                    {d.year}
                  </text>
                );
              })}
            </svg>
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 12, marginTop: 6, flexWrap: 'wrap' }}>
            <span style={{ color: '#4f46e5', fontWeight: 700 }}>━ Avg Difficulty Index (1.0 Easy → 4.0 Very Hard)</span>
            <span style={{ color: '#e11d48', fontWeight: 700 }}>┅ Pair-Matching / Multi-Statement / Data Sufficiency Share (%)</span>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <ShieldCheck size={17} color="#059669" /> 5-Year Rolling Holdout Backtest
            </h3>
          </div>
          <p style={{ fontSize: 12.5, marginBottom: 10 }}>
            Predicts each exam year using strictly prior data. Top-5 Prelims micro-topics & Top-10 Mains micro-topics achieve:
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Prelims Top-5 Hit</th>
                  <th>Mains Top-10 Hit</th>
                </tr>
              </thead>
              <tbody>
                {analytics.backtest.map((b) => (
                  <tr key={b.year}>
                    <td><strong>{b.year}</strong></td>
                    <td><span className="tag tag-emerald">{b.prelimsHitPct}% ({b.prelimsTop8Hit}/{b.prelimsTotal})</span></td>
                    <td><span className="tag tag-primary">{b.mainsHitPct}% ({b.mainsTopHit}/{b.mainsTotal})</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Revisit Queue from User Attempts */}
      {revisitList.length > 0 && (
        <section className="card" style={{ borderColor: '#fecdd3', background: '#fff1f2' }}>
          <div className="card-header">
            <h3 className="card-title">
              <AlertCircle size={17} color="#e11d48" /> Weak Topic Revisit Queue ({revisitList.length})
            </h3>
          </div>
          {revisitList.map((q) => (
            <div key={q.id} className="row-item">
              <div>
                <span className="tag tag-rose" style={{ marginRight: 8 }}>{q.year} · {q.paper}</span>
                <span style={{ fontSize: 13.5 }}>{q.question.slice(0, 160)}...</span>
              </div>
              <button className="btn btn-sm" onClick={() => onSchedule(`Reattempt: ${q.year} ${q.paper} · ${q.question.slice(0, 90)}`, `question:${q.id}`)}>
                Schedule Reattempt
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Next-Year (2027) Forecast Feed */}
      <div className="tabs">
        {papers.map((p) => (
          <button key={p} className={`tab-btn ${paperFilter === p ? 'active' : ''}`} onClick={() => setPaperFilter(p)}>
            {p}
          </button>
        ))}
      </div>

      <div className="stack">
        {predictions.map((p) => (
          <article key={p.microTopicId} className="card">
            <div className="card-header" style={{ marginBottom: 8 }}>
              <div style={{ flex: 1 }}>
                <div className="meta-line" style={{ marginBottom: 4 }}>
                  <span className="tag tag-primary">{p.paper}</span>
                  <span className="tag">{p.subject}</span>
                  <span className="tag tag-emerald">{p.probabilityScore}% Predicted Probability</span>
                  <span className="tag tag-amber">5-Yr Surge: {p.recent5Yr} Qs (Momentum {p.momentumRatio}x)</span>
                  <span className="tag">Last Asked: {p.lastAskedYear} ({p.yearsSinceLast}y gap)</span>
                </div>
                <h3 style={{ fontSize: 16.5 }}>{p.title}</h3>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-sm btn-primary" onClick={() => onSchedule(`2027 Forecast Drill: ${p.topSubPoint}`, `micro:${p.microTopicId}`)}>
                  <CalendarPlus size={14} /> Schedule Drill
                </button>
                <button className="btn btn-sm" onClick={() => onDrillPyqs(p.paper, p.microTopicId)}>
                  Past Qs ({p.total30Yr})
                </button>
              </div>
            </div>

            <div className="progress-track" style={{ marginBottom: 10 }}>
              <div className="progress-fill" style={{ width: `${p.probabilityScore}%` }} />
            </div>

            <div style={{ fontSize: 13, background: '#f8faff', border: '1px solid var(--primary-border)', borderRadius: 9, padding: '10px 13px' }}>
              <div style={{ fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Sparkles size={14} /> Predicted 2027 Practice Brief · Format: {p.dominantType}
              </div>
              <div style={{ color: 'var(--ink)' }}>{p.predictedPrompt}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 5 }}>
                <strong>Highest-Yield Sub-Point:</strong> {p.topSubPoint} · <strong>Latest Benchmark:</strong> "{p.sampleLatestQ}..."
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
