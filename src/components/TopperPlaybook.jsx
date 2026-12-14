import React, { useMemo, useState } from 'react';
import { Award, Layers, BookOpen, Compass, ExternalLink, Repeat, CheckCircle2, FileText, Search } from 'lucide-react';
import CollapsibleSection from './CollapsibleSection';
import { docHref } from '../utils/scheduler';

export default function TopperPlaybook({ toppers, onOpenRevisionModal, onSchedule }) {
  const [tab, setTab] = useState('subjectvault');
  const [paperFilter, setPaperFilter] = useState('All');
  const [kindFilter, setKindFilter] = useState('All');
  const [search, setSearch] = useState('');

  const subjectVault = toppers.subjectWiseDownloads || [];

  const filteredVault = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjectVault.filter((item) => {
      if (paperFilter !== 'All' && item.paper !== paperFilter) return false;
      if (kindFilter !== 'All' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return `${item.title} ${item.topper} ${item.rank} ${item.subject} ${item.excerpt || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [subjectVault, paperFilter, kindFilter, search]);

  const papersList = useMemo(
    () => ['All', ...Array.from(new Set(subjectVault.map((s) => s.paper).filter(Boolean)))],
    [subjectVault]
  );

  return (
    <div className="stack" style={{ gap: 18 }}>
      {/* Golden Consensus Banner */}
      <section className="hero-card" style={{ background: 'linear-gradient(125deg, #064e3b 0%, #047857 52%, #059669 100%)' }}>
        <div className="hero-eyebrow">5-YEAR TOPPER STRATEGY SYNTHESIS + SUBJECT-WISE ANSWER SHEET VAULT (2021–2026)</div>
        <h2 className="hero-title">{toppers.overview.consensusTitle}</h2>
        <div style={{ marginTop: 10, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            className="btn"
            style={{ background: '#fef08a', borderColor: '#fef08a', color: '#064e3b' }}
            onClick={onOpenRevisionModal}
          >
            <Repeat size={15} /> Schedule 1-7-21 Spaced Revision
          </button>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}>
            {subjectVault.length} Subject-Wise Topper Booklets &amp; Evaluated Copies (Google Drive Synced)
          </span>
        </div>
      </section>

      {/* Collapsible Golden Rules by default */}
      <CollapsibleSection
        defaultOpen={false}
        title={`5 Golden Topper Rules & Target Revision Counts (${toppers.overview.goldenRules.length} rules)`}
        badge="Consensus Strategy"
        icon={<CheckCircle2 size={16} color="#059669" />}
      >
        <div className="grid-2" style={{ gap: 10, marginBottom: 14 }}>
          {toppers.overview.goldenRules.map((rule, idx) => (
            <div key={idx} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 13px', fontSize: 13 }}>
              <CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} color="#059669" />
              {rule}
            </div>
          ))}
        </div>
        <div className="grid-2" style={{ gap: 10 }}>
          {Object.entries(toppers.overview.revisionTargets).map(([k, v]) => (
            <div key={k} style={{ padding: 10, borderRadius: 10, border: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{k}</div>
              <div style={{ fontSize: 12.5, color: 'var(--emerald)', fontWeight: 600, marginTop: 3 }}>{v}</div>
            </div>
          ))}
        </div>
      </CollapsibleSection>

      {/* Sub-navigation tabs */}
      <div className="tabs">
        {[
          ['subjectvault', `1. Subject-Wise Notes & Answer Copies (${subjectVault.length})`],
          ['profiles', `2. Rank 1–15 Profiles & MGP Booklets (${toppers.topperProfiles.length})`],
          ['matrix', '3. Subject Booklist & Revisions'],
          ['sequence', '4. Reading Sequence & Phases'],
          ['papers', '5. Paper-Wise Attempt Strategy'],
        ].map(([k, label]) => (
          <button key={k} className={`tab-btn ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: BULK SUBJECT-WISE TOPPER NOTES & EVALUATED ANSWER COPIES */}
      {tab === 'subjectvault' && (
        <div className="stack">
          <div className="card" style={{ padding: '14px 18px' }}>
            <div className="tabs" style={{ marginBottom: 10 }}>
              {papersList.map((p) => (
                <button key={p} className={`tab-btn ${paperFilter === p ? 'active' : ''}`} onClick={() => setPaperFilter(p)}>
                  {p}
                </button>
              ))}
            </div>
            <div className="filter-bar" style={{ marginBottom: 0 }}>
              <div style={{ position: 'relative', flex: '1 1 240px' }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--muted)' }} />
                <input
                  className="input"
                  style={{ width: '100%', paddingLeft: 34 }}
                  placeholder="Search topper name (Preeti, Rupal, Sruthii, Geetika, Shruti, Anudeep...) or subject..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select className="select" value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
                <option value="All">All Types (Notes + Copies)</option>
                <option value="Topper Subject Notes">Topper Subject Notes</option>
                <option value="Evaluated Answer Copy">Evaluated Answer Copies</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            {filteredVault.map((item) => {
              const href = docHref(item.offlineUrl, item.remoteUrl);
              return (
                <article key={item.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="meta-line">
                    <span className="tag tag-emerald">{item.rank}</span>
                    <span className="tag tag-primary">{item.paper}</span>
                    <span className="tag tag-sky">{item.kind}</span>
                    {item.pages > 0 && <span className="tag mono">{item.pages} pp · {item.sizeMB} MB</span>}
                  </div>
                  <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: 0, lineHeight: 1.35 }}>{item.title}</h3>
                  <div className="small muted">{item.subject} · {item.topper} ({item.year})</div>
                  {item.excerpt && (
                    <CollapsibleSection
                      defaultOpen={false}
                      title="Preview Opening Extract"
                      bodyStyle={{ marginTop: 8, paddingTop: 8 }}
                    >
                      <div className="small" style={{ color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                        {item.excerpt}
                      </div>
                    </CollapsibleSection>
                  )}
                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                    {href ? (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                        <FileText size={13} /> Open Cloud PDF <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="small muted">Uploading to Cloud Drive...</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: TOPPER PROFILES */}
      {tab === 'profiles' && (
        <div className="stack">
          {toppers.topperProfiles.map((tp, idx) => (
            <CollapsibleSection
              key={idx}
              defaultOpen={idx < 2}
              title={`${tp.name} · ${tp.rank} (CSE ${tp.year})`}
              subtitle={`Optional: ${tp.optional} — ${tp.focus.slice(0, 110)}...`}
              badge={`${tp.materials?.length || 0} PDFs`}
              icon={<Award size={17} color="#d97706" />}
              actions={
                tp.url && (
                  <a className="btn btn-sm" href={tp.url} target="_blank" rel="noopener noreferrer">
                    Source <ExternalLink size={12} />
                  </a>
                )
              }
            >
              <p style={{ fontSize: 13.5, marginTop: 0 }}>{tp.focus}</p>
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
                    <a key={i} className="btn btn-sm btn-primary" href={m.url} target="_blank" rel="noopener noreferrer">
                      <BookOpen size={13} /> {m.label} <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              )}
            </CollapsibleSection>
          ))}
        </div>
      )}

      {tab === 'matrix' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Seq</th>
                <th>Subject</th>
                <th>Primary &amp; Supplementary Sources</th>
                <th>Course Module</th>
                <th>Revisions &amp; Split</th>
                <th>Scoring Topics &amp; Tough Concepts</th>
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

      {tab === 'sequence' && (
        <div className="grid-2">
          {toppers.preparationPhases.map((ph, idx) => (
            <CollapsibleSection
              key={idx}
              defaultOpen={idx === 0}
              title={ph.phase}
              subtitle={`${ph.months} · ${ph.dailySplit}`}
              badge="Phase"
              icon={<Layers size={16} color="#4f46e5" />}
            >
              <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, display: 'grid', gap: 6, color: 'var(--ink-secondary)' }}>
                {ph.sequence.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--surface-subtle)', borderRadius: 8, fontSize: 12.5 }}>
                <strong>Milestone:</strong> {ph.milestone}
              </div>
            </CollapsibleSection>
          ))}
        </div>
      )}

      {tab === 'papers' && (
        <div className="grid-2">
          {toppers.paperAttemptStrategies.map((p, idx) => (
            <CollapsibleSection
              key={p.paper}
              defaultOpen={idx < 2}
              title={p.paper}
              subtitle={`${p.marks} · ${p.staticDynamic}`}
              badge="Attempt Strategy"
              icon={<Compass size={16} color="#4f46e5" />}
            >
              <p style={{ fontSize: 13.5, color: 'var(--ink)', marginTop: 0 }}>
                <strong>Execution Protocol:</strong> {p.passMethod}
              </p>
              <p style={{ fontSize: 13, marginTop: 8, marginBottom: 0 }}>
                <strong>Traps &amp; Scoring Differentiators:</strong> {p.pitfallsAndTactics}
              </p>
            </CollapsibleSection>
          ))}
        </div>
      )}
    </div>
  );
}
