import React, { useMemo, useState } from 'react';
import {
  Landmark,
  BookOpen,
  FileArchive,
  Award,
  Check,
  ExternalLink,
  Search,
  MapPin,
  HelpCircle,
} from 'lucide-react';
import { docHref } from '../utils/scheduler';

const HIST_PILLARS = [
  { key: 'lectures', label: 'Lectures / Core Read' },
  { key: 'books', label: 'Standard Chapters' },
  { key: 'historiography', label: 'Historiography' },
  { key: 'maps', label: 'Map & Site Notes' },
  { key: 'pyqs', label: 'PYQs Solved' },
  { key: 'answers', label: 'QCA Timed Practice' },
];

export default function HistoryOptionalHub({
  historyData,
  state,
  onToggleHistPillar,
}) {
  const [subTab, setSubTab] = useState('modules');
  const [pyqSearch, setPyqSearch] = useState('');
  const [paperFilter, setPaperFilter] = useState('All');

  const modules = historyData?.modules || [];
  const papers = historyData?.papers || [];
  const pyqs = historyData?.pyqs || [];
  const ncerts = historyData?.ncertExtracts || [];
  const ssh = historyData?.selfStudyHistoryNotes || {};
  const toppers = historyData?.topperInsights || [];
  const tgNotes = historyData?.telegramNotes || [];
  const histPillarDone = state.histPillarDone || {};

  const filteredPyqs = useMemo(() => {
    const q = pyqSearch.trim().toLowerCase();
    return pyqs.filter((item) => {
      if (paperFilter !== 'All' && item.paper !== paperFilter) return false;
      if (!q) return true;
      return item.question.toLowerCase().includes(q) || String(item.year).includes(q);
    });
  }, [pyqs, paperFilter, pyqSearch]);

  const totalPillarSlots = modules.length * HIST_PILLARS.length;
  const completedPillarSlots = modules.reduce(
    (s, m) => s + HIST_PILLARS.filter((p) => histPillarDone[`${m.id}:${p.key}`]).length,
    0
  );
  const overallPct = totalPillarSlots ? Math.round((completedPillarSlots / totalPillarSlots) * 100) : 0;

  return (
    <div className="stack">
      <div className="hero-card">
        <div className="hero-eyebrow">
          UPSC CSE Optional Paper I &amp; II · 500 Marks Dedicated Command Hub
        </div>
        <h2 className="hero-title">History Optional 360° Workspace</h2>
        <div className="hero-meta">
          Full Ancient, Medieval, Modern &amp; World History coverage: official UPSC Question Papers &amp; extracted PYQs, downloaded NCERT History chapters, SelfStudyHistory solved notes &amp; 20-site map briefs, historiography books, and topper copies.
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.24)' }}>
            Mastery: {overallPct}% ({completedPillarSlots}/{totalPillarSlots} pillars)
          </span>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.24)' }}>
            {papers.length} Offline UPSC Papers · {pyqs.length} Extracted PYQs · {ncerts.length} NCERT Chapters
          </span>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'modules' ? 'active' : ''}`} onClick={() => setSubTab('modules')}>
          <Landmark size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Syllabus &amp; 6-Pillar Modules ({modules.length})
        </button>
        <button className={`tab-btn ${subTab === 'pyqs' ? 'active' : ''}`} onClick={() => setSubTab('pyqs')}>
          <HelpCircle size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Official Papers &amp; PYQs ({pyqs.length})
        </button>
        <button className={`tab-btn ${subTab === 'notes' ? 'active' : ''}`} onClick={() => setSubTab('notes')}>
          <MapPin size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Topper Notes, Maps &amp; Telegram
        </button>
        <button className={`tab-btn ${subTab === 'ncert' ? 'active' : ''}`} onClick={() => setSubTab('ncert')}>
          <BookOpen size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Downloaded NCERT Extracts ({ncerts.length})
        </button>
      </div>

      {subTab === 'modules' && (
        <div className="stack">
          {modules.map((m) => {
            const doneCount = HIST_PILLARS.filter((p) => histPillarDone[`${m.id}:${p.key}`]).length;
            const modPct = Math.round((doneCount / HIST_PILLARS.length) * 100);
            return (
              <div key={m.id} className="card">
                <div className="card-header">
                  <div>
                    <span className="tag tag-primary" style={{ marginBottom: 6 }}>{m.paper}</span>
                    <h3 style={{ fontSize: 17.5, fontWeight: 700 }}>{m.title}</h3>
                  </div>
                  <span className={`tag ${modPct >= 80 ? 'tag-emerald' : 'tag-amber'}`}>{modPct}% Done</span>
                </div>

                <div className="grid-2" style={{ gap: 14, fontSize: 13.5, marginBottom: 14 }}>
                  <div style={{ background: 'var(--bg)', padding: 14, borderRadius: 10 }}>
                    <strong>Standard Sources:</strong>
                    <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
                      {m.books.map((b, i) => <li key={i}>{b}</li>)}
                    </ul>
                  </div>
                  <div style={{ background: 'var(--bg)', padding: 14, borderRadius: 10 }}>
                    <strong>Topper Historiography &amp; Map Edge:</strong>
                    <p style={{ marginTop: 6 }}>{m.topperTip}</p>
                    <p style={{ marginTop: 6, color: 'var(--primary)' }}><strong>Focus:</strong> {m.mapFocus}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  {(m.chapters || []).map((ch, idx) => {
                    const k = `${m.id}:ch:${idx}`;
                    const on = Boolean(histPillarDone[k]);
                    return (
                      <button key={k} className={`chapter-pill ${on ? 'done' : ''}`} onClick={() => onToggleHistPillar(k)}>
                        <Check size={13} /> {ch}
                      </button>
                    );
                  })}
                </div>

                <div className="pillar-grid">
                  {HIST_PILLARS.map((p) => {
                    const k = `${m.id}:${p.key}`;
                    const on = Boolean(histPillarDone[k]);
                    return (
                      <button key={p.key} className={`pillar-btn ${on ? 'done' : ''}`} onClick={() => onToggleHistPillar(k)}>
                        <span style={{ fontWeight: 700 }}>{p.label}</span>
                        <span>{on ? '100%' : '0%'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="card">
            <details>
              <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 15 }}>
                Official UPSC History Optional Paper I &amp; II Syllabus Text (Expand)
              </summary>
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.6, marginTop: 12, color: 'var(--ink-secondary)' }}>
                {historyData?.officialSyllabus?.text || 'Syllabus loaded'}
              </pre>
            </details>
          </div>
        </div>
      )}

      {subTab === 'pyqs' && (
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><FileArchive size={16} /> Offline Official UPSC History Optional PDFs ({papers.length})</h3>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {papers.map((p) => (
                <a key={p.filename} href={docHref(p.offlineUrl, p.officialUrl)} target="_blank" rel="noreferrer" className="btn btn-sm">
                  {p.year} · {p.paper} ({p.sizeMB} MB) <ExternalLink size={12} />
                </a>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="filter-bar" style={{ marginBottom: 0 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--muted)' }} />
                <input
                  className="input"
                  style={{ width: '100%', paddingLeft: 34 }}
                  placeholder="Search History Optional questions (Ashoka, Guptas, Mansabdari, 1857, Cold War...)"
                  value={pyqSearch}
                  onChange={(e) => setPyqSearch(e.target.value)}
                />
              </div>
              <select className="select" value={paperFilter} onChange={(e) => setPaperFilter(e.target.value)}>
                <option value="All">All Papers</option>
                <option value="History Paper I">History Paper I</option>
                <option value="History Paper II">History Paper II</option>
              </select>
            </div>
          </div>

          <div className="stack">
            {filteredPyqs.slice(0, 60).map((q) => (
              <div key={q.id} className="card" style={{ padding: '18px 22px' }}>
                <div className="meta-line" style={{ marginBottom: 8 }}>
                  <span className="tag tag-primary">{q.year}</span>
                  <span className="tag tag-sky">{q.paper}</span>
                  <a href={docHref(q.offlinePdf, q.officialUrl)} target="_blank" rel="noreferrer" className="tag tag-emerald">
                    Open Paper PDF <ExternalLink size={11} />
                  </a>
                </div>
                <div style={{ fontSize: 14.5, lineHeight: 1.65, fontWeight: 500 }}>{q.question}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'notes' && (
        <div className="stack">
          <div className="grid-2">
            {toppers.map((tp, idx) => (
              <div key={idx} className="card">
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{tp.name}</h3>
                <p style={{ fontSize: 13.5 }}>{tp.highlight}</p>
                <div className="stack" style={{ gap: 8, marginTop: 10 }}>
                  {(tp.offlineCopies || []).map((c) => (
                    <a key={c.filename} href={c.url} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ justifyContent: 'space-between' }}>
                      <span>{c.title}</span>
                      <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><MapPin size={16} /> SelfStudyHistory Solved PYQs, Historical Maps &amp; Topic Articles</h3>
            </div>
            <div className="grid-2">
              {Object.entries(ssh).map(([era, posts]) => (
                <div key={era} style={{ background: 'var(--bg)', padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
                  <h4 style={{ textTransform: 'capitalize', fontSize: 15, marginBottom: 8 }}>{era} Notes ({posts.length})</h4>
                  <div className="stack" style={{ gap: 8 }}>
                    {posts.slice(0, 6).map((p) => (
                      <a key={p.id} href={p.url} target="_blank" rel="noreferrer" style={{ fontSize: 13, fontWeight: 600 }}>
                        • {p.title}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {tgNotes.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title"><Award size={16} /> Topper Telegram Posts Referenced for History ({tgNotes.length})</h3>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                {tgNotes.slice(0, 12).map((t, i) => (
                  <div key={i} style={{ padding: 12, borderRadius: 10, background: 'var(--bg)' }}>
                    <div className="meta-line" style={{ marginBottom: 4 }}>
                      <span className="tag tag-primary">{t.channel}</span>
                      {t.docTitle && <span className="tag tag-emerald">{t.docTitle}</span>}
                    </div>
                    <p style={{ fontSize: 13, margin: 0 }}>{t.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'ncert' && (
        <div className="stack">
          {ncerts.map((nc) => (
            <div key={nc.id} className="card">
              <div className="card-header" style={{ marginBottom: 8 }}>
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span className="tag tag-primary">{nc.bookTitle}</span>
                    <span className="tag tag-sky">Chapter {nc.chapterNum}</span>
                    <span className="tag">{nc.pages} Pages</span>
                  </div>
                  <h4 style={{ fontSize: 15.5, fontWeight: 700 }}>{nc.title}</h4>
                </div>
                <a href={docHref(nc.offlineUrl, nc.sourceUrl)} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
                  Open NCERT PDF <ExternalLink size={12} />
                </a>
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.65, background: 'var(--bg)', padding: '12px 14px', borderRadius: 10 }}>
                {nc.excerpt}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
