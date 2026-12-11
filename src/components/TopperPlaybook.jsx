import React, { useState } from 'react';
import { Award, Layers, BookOpen, Compass, ExternalLink, Repeat, CheckCircle2 } from 'lucide-react';

export default function TopperPlaybook({ toppers, onOpenRevisionModal, onSchedule }) {
  const [tab, setTab] = useState('sequence');

  return (
    <div className="stack" style={{ gap: 18 }}>
      {/* Golden Consensus Banner */}
      <section className="hero-card" style={{ background: 'linear-gradient(125deg, #064e3b 0%, #047857 52%, #059669 100%)' }}>
        <div className="hero-eyebrow">5-YEAR TOPPER STRATEGY SYNTHESIS (2021–2026)</div>
        <h2 className="hero-title">{toppers.overview.consensusTitle}</h2>
        <div className="grid-2" style={{ gap: 10, marginTop: 12 }}>
          {toppers.overview.goldenRules.map((rule, idx) => (
            <div
              key={idx}
              style={{
                background: 'rgba(255,255,255,0.12)',
                borderRadius: 10,
                padding: '10px 13px',
                fontSize: 13,
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} color="#a7f3d0" />
              <span>{rule}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="btn"
            style={{ background: '#fef08a', borderColor: '#fef08a', color: '#064e3b' }}
            onClick={onOpenRevisionModal}
          >
            <Repeat size={15} /> Schedule 1-7-21 Spaced Revision
          </button>
        </div>
      </section>

      {/* Sub-navigation tabs */}
      <div className="tabs">
        {[
          ['sequence', '1. Reading Sequence & Phases'],
          ['matrix', '2. Subject Booklist, Revisions & Tough Concepts'],
          ['papers', '3. Paper-Wise Attempt Strategy'],
          ['profiles', '4. Topper Profiles & MGP Answer Copies (10)'],
        ].map(([k, label]) => (
          <button key={k} className={`tab-btn ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'sequence' && (
        <div className="stack">
          <div className="grid-2">
            {toppers.preparationPhases.map((ph, idx) => (
              <div key={idx} className="card">
                <div className="meta-line" style={{ marginBottom: 6 }}>
                  <span className="tag tag-primary">{ph.months}</span>
                  <span className="tag tag-emerald">{ph.dailySplit}</span>
                </div>
                <h3 style={{ fontSize: 17, marginBottom: 10 }}>{ph.phase}</h3>
                <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, display: 'grid', gap: 6, color: 'var(--ink-secondary)' }}>
                  {ph.sequence.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
                <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--surface-subtle)', borderRadius: 8, fontSize: 12.5 }}>
                  <strong>Milestone:</strong> {ph.milestone}
                </div>
              </div>
            ))}
          </div>

          <section className="card">
            <div className="card-header">
              <h3 className="card-title"><Layers size={16} color="#4f46e5" /> Recommended Revision Counts by Tier</h3>
            </div>
            <div className="grid-2">
              {Object.entries(toppers.overview.revisionTargets).map(([k, v]) => (
                <div key={k} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{k}</div>
                  <div style={{ fontSize: 13, color: 'var(--emerald)', fontWeight: 600, marginTop: 4 }}>{v}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'matrix' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Seq</th>
                <th>Subject</th>
                <th>Primary & Supplementary Sources</th>
                <th>Course Module</th>
                <th>Revisions & Split</th>
                <th>Scoring Topics & Tough Concepts</th>
              </tr>
            </thead>
            <tbody>
              {toppers.subjectMatrix.map((row) => (
                <tr key={row.subject}>
                  <td><span className="tag tag-primary">#{row.order}</span></td>
                  <td>
                    <strong>{row.subject}</strong>
                    <div style={{ marginTop: 6 }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => onSchedule(`Topper Seq #${row.order}: ${row.subject} (${row.primaryBook.split('+')[0].trim()})`, '')}
                      >
                        + Schedule
                      </button>
                    </div>
                  </td>
                  <td style={{ minWidth: 210 }}>
                    <div><strong>Core:</strong> {row.primaryBook}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}><strong>Value-Add:</strong> {row.supplementary}</div>
                  </td>
                  <td style={{ minWidth: 165 }}>
                    <span className="tag tag-sky">{row.sarrthiModule}</span>
                  </td>
                  <td style={{ minWidth: 135 }}>
                    <div><span className="tag tag-emerald">{row.revisions}</span></div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{row.staticDynamic}</div>
                  </td>
                  <td style={{ minWidth: 260 }}>
                    <div><strong>Scoring:</strong> {row.scoringTopics}</div>
                    <div style={{ fontSize: 12, color: '#92400e', marginTop: 4 }}>
                      <strong>Tough Concepts:</strong> {row.toughConcepts}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'papers' && (
        <div className="grid-2">
          {toppers.paperAttemptStrategies.map((p) => (
            <article key={p.paper} className="card">
              <div className="meta-line" style={{ marginBottom: 6 }}>
                <span className="tag tag-primary">{p.marks}</span>
                <span className="tag tag-amber">{p.staticDynamic}</span>
              </div>
              <h3 style={{ fontSize: 17, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Compass size={16} color="#4f46e5" /> {p.paper}
              </h3>
              <p style={{ fontSize: 13.5, color: 'var(--ink)' }}>
                <strong>Execution Protocol:</strong> {p.passMethod}
              </p>
              <p style={{ fontSize: 13, marginTop: 8 }}>
                <strong>Traps & Scoring Differentiators:</strong> {p.pitfallsAndTactics}
              </p>
            </article>
          ))}
        </div>
      )}

      {tab === 'profiles' && (
        <div className="stack">
          {toppers.topperProfiles.map((tp, idx) => (
            <article key={idx} className="card">
              <div className="card-header" style={{ marginBottom: 8 }}>
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span className="tag tag-emerald">{tp.rank}</span>
                    <span className="tag tag-primary">CSE {tp.year}</span>
                    <span className="tag">Optional: {tp.optional}</span>
                  </div>
                  <h3 style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Award size={17} color="#d97706" /> {tp.name}
                  </h3>
                </div>
                {tp.url && (
                  <a className="btn btn-sm" href={tp.url} target="_blank" rel="noopener noreferrer">
                    Strategy Source <ExternalLink size={13} />
                  </a>
                )}
              </div>
              <p style={{ fontSize: 13.5 }}>{tp.focus}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {tp.keyInsights.map((ins, i) => (
                  <span key={i} className="tag" style={{ borderRadius: 8, padding: '5px 10px', fontWeight: 500 }}>
                    • {ins}
                  </span>
                ))}
              </div>
              {tp.materials?.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                  {tp.materials.map((m, i) => (
                    <a key={i} className="btn btn-sm" href={m.url} target="_blank" rel="noopener noreferrer">
                      <BookOpen size={13} /> {m.label} <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
