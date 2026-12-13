import React, { useEffect, useMemo, useState } from 'react';
import {
  Newspaper,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  Search,
  Sparkles,
  TrendingUp,
  BookMarked,
} from 'lucide-react';

export default function CurrentAffairsHub({
  caData,
  state,
  onToggleCaRead,
  onSelectCaMcq,
  onRefreshCa,
  onOpenTopicDiscussion,
  notify,
}) {
  const [data, setData] = useState(caData);
  const [catFilter, setCatFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetch('/api/ca-live')
      .then((r) => (r.ok ? r.json() : null))
      .then((live) => {
        if (live?.items?.length) {
          setData((prev) => ({
            ...prev,
            ...live,
            magazines: live.magazines?.length ? live.magazines : prev?.magazines || [],
          }));
        }
      })
      .catch(() => {});
  }, []);

  const items = data?.items || [];
  const magazines = data?.magazines || caData?.magazines || [];
  const caRead = state.caRead || {};
  const mcqSelections = state.mcqSelections || {};

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.category).filter(Boolean)))],
    [items]
  );
  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.subject).filter(Boolean)))],
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (catFilter !== 'All' && it.category !== catFilter) return false;
      if (subjectFilter !== 'All' && it.subject !== subjectFilter) return false;
      if (!q) return true;
      return (
        it.title.toLowerCase().includes(q) ||
        it.summary.toLowerCase().includes(q) ||
        it.source.toLowerCase().includes(q) ||
        it.microTopicTitle.toLowerCase().includes(q)
      );
    });
  }, [items, catFilter, subjectFilter, search]);

  const readCount = items.filter((i) => caRead[i.id]).length;
  const pct = items.length ? Math.round((readCount / items.length) * 100) : 0;

  const handleRefreshLive = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/refresh-ca', { method: 'POST' });
      const json = await res.json();
      if (res.ok && json.ok) {
        setData(json);
        onRefreshCa?.(json);
        notify?.(`Pulled ${json.totalItems} live Current Affairs & PIB items with Prelims MCQs.`);
      } else {
        notify?.(json.error || 'Could not refresh live feeds right now.');
      }
    } catch (err) {
      notify?.(err.message);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="stack">
      <div className="hero-card">
        <div className="hero-eyebrow">
          Daily Live Feed · The Hindu, Indian Express Explained, LiveMint Economy, InsightsIAS & PIB Govt of India
        </div>
        <h2 className="hero-title">Current Affairs Intelligence & Prospective UPSC Prelims MCQs</h2>
        <div className="hero-meta">
          Every news headline & editorial is automatically mapped to its exact UPSC Subject & Syllabus Micro-Topic, paired with a prospective statement-based Prelims MCQ. Marking an article complete updates your prep readiness progress.
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            className="btn btn-sm"
            style={{ background: '#fff', color: '#312e81', borderColor: '#fff' }}
            onClick={handleRefreshLive}
            disabled={refreshing}
          >
            <RefreshCw size={14} /> {refreshing ? 'Pulling Live Feeds...' : 'Pull Today’s Latest News & PIB'}
          </button>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}>
            {readCount} / {items.length} Briefings Completed ({pct}%)
          </span>
          <span className="tag" style={{ background: 'rgba(16,185,129,0.22)', color: '#d1fae5', borderColor: 'rgba(52,211,153,0.4)' }}>
            Auto-Refreshed Daily at 10:00 PM IST
          </span>
        </div>
      </div>

      {/* Indian Express Digital Plus Monthly Magazines */}
      {magazines.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <BookMarked size={17} color="#4f46e5" /> Indian Express Digital Plus Magazines ({magazines.length} Issues · Apr–Nov 2026)
              </h3>
              <div className="meta-line">
                Extracted monthly special issues &amp; investigative reports mapped to GS topics
              </div>
            </div>
            <a href="https://indianexpress.com/digital-plus/" target="_blank" rel="noreferrer" className="btn btn-sm">
              Open Digital Plus Portal <ExternalLink size={12} />
            </a>
          </div>
          <div className="grid-3">
            {magazines.slice(0, 9).map((m) => (
              <div key={m.id} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="tag tag-primary">{m.paper}</span>
                  <span className="tag">{m.date}</span>
                  {m.pages > 0 && <span className="tag tag-emerald">{m.pages}p · {m.sizeMB} MB</span>}
                </div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>{m.title}</div>
                <p style={{ fontSize: 12.5, margin: 0, color: 'var(--muted)' }}>{m.excerpt?.slice(0, 145)}...</p>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                  <a href={m.remoteUrl || m.pdfUrl || m.offlineUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
                    Read PDF <ExternalLink size={12} />
                  </a>
                  {m.offlineUrl && window.location.hostname === 'localhost' && (
                    <a href={m.offlineUrl} target="_blank" rel="noreferrer" className="btn btn-sm">
                      Offline Copy
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="tabs">
          {categories.map((c) => (
            <button key={c} className={`tab-btn ${catFilter === c ? 'active' : ''}`} onClick={() => setCatFilter(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--muted)' }} />
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Filter news headlines, ministries, schemes, or prospective Prelims themes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            {subjects.map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Subjects' : s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* News Cards + Embedded Prospective Prelims MCQ */}
      <div className="stack">
        {filtered.slice(0, 50).map((it) => {
          const isRead = Boolean(caRead[it.id]);
          const mcq = it.mcq;
          const chosen = mcq ? mcqSelections[mcq.mcqId] : null;
          return (
            <article key={it.id} className="mcq-card" style={{ borderLeft: isRead ? '4px solid var(--emerald)' : '4px solid var(--primary)' }}>
              <div className="card-header" style={{ marginBottom: 10 }}>
                <div>
                  <div className="meta-line" style={{ marginBottom: 6 }}>
                    <span className="tag tag-primary">{it.source}</span>
                    <span className="tag tag-sky">{it.category}</span>
                    <span className="tag tag-amber">{it.paper} · {it.subject}</span>
                    {it.pubDate && <span className="tag">{it.pubDate}</span>}
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.35 }}>{it.title}</h3>
                  <div className="meta-line" style={{ marginTop: 4 }}>
                    <TrendingUp size={13} color="#4f46e5" />
                    <span>Syllabus Tag: <strong>{it.microTopicTitle}</strong></span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className={`btn btn-sm ${isRead ? 'btn-emerald' : ''}`}
                    onClick={() => onToggleCaRead(it.id, it.microTopicId)}
                  >
                    <CheckCircle2 size={14} /> {isRead ? 'Counted in Prep' : 'Mark Complete (+Prep)'}
                  </button>
                  {onOpenTopicDiscussion && (
                    <button className="btn btn-sm" onClick={() => onOpenTopicDiscussion(it.microTopicId)}>
                      Topic Notes
                    </button>
                  )}
                  {it.url && (
                    <a href={it.url} target="_blank" rel="noreferrer" className="btn btn-sm">
                      Source <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>

              <p style={{ fontSize: 14, color: 'var(--ink-secondary)', marginBottom: 14 }}>{it.summary}</p>

              {mcq && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <Sparkles size={13} /> Prospective UPSC Prelims Statement MCQ ({mcq.mcqId})
                  </div>
                  <div style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 8 }}>{mcq.stem}</div>
                  <div className="mcq-statements" style={{ margin: '8px 0 12px', padding: '12px 16px' }}>
                    {mcq.statements.map((st, idx) => (
                      <div key={idx} className="mcq-statement" style={{ fontSize: 13.5 }}>{st}</div>
                    ))}
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 10 }}>{mcq.questionPrompt}</div>
                  <div className="mcq-option-grid">
                    {mcq.options.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        className={`mcq-option ${chosen === opt.key ? 'selected' : ''}`}
                        style={{ padding: '11px 14px', fontSize: 13.5 }}
                        onClick={() => onSelectCaMcq(mcq.mcqId, opt.key)}
                      >
                        <span className="mcq-option-badge">{opt.label}</span>
                        <span>{opt.text}</span>
                      </button>
                    ))}
                  </div>
                  {chosen && (
                    <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: 'var(--emerald-soft)', fontSize: 13 }}>
                      <strong>Answer Guide ({mcq.recommendedOption.toUpperCase()}):</strong> {mcq.explanation}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
