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
  Flame,
  Landmark,
  FileText,
} from 'lucide-react';
import CollapsibleSection from './CollapsibleSection';
import { docHref } from '../utils/scheduler';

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
  const [hubTab, setHubTab] = useState('newspaper'); // 'newspaper' | 'pib' | 'mcqs' | 'magazines'
  const [ieSection, setIeSection] = useState('All');
  const [pibCat, setPibCat] = useState('All');
  const [catFilter, setCatFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [hotspotOnly, setHotspotOnly] = useState(false);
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
            newspaperDigest: live.newspaperDigest?.analyzedArticles?.length
              ? live.newspaperDigest
              : prev?.newspaperDigest,
            pibAndBudgetUpdates: live.pibAndBudgetUpdates?.length
              ? live.pibAndBudgetUpdates
              : prev?.pibAndBudgetUpdates || [],
          }));
        }
      })
      .catch(() => {});
  }, []);

  const items = data?.items || [];
  const magazines = data?.magazines || caData?.magazines || [];
  const ieDigest = data?.newspaperDigest || caData?.newspaperDigest || { analyzedArticles: [], sections: [] };
  const ieArticles = ieDigest.analyzedArticles || [];
  const pibUpdates = data?.pibAndBudgetUpdates || caData?.pibAndBudgetUpdates || [];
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
  const ieSectionsList = useMemo(
    () => ['All', ...Array.from(new Set(ieArticles.map((a) => a.section).filter(Boolean)))],
    [ieArticles]
  );
  const pibCatsList = useMemo(
    () => ['All', ...Array.from(new Set(pibUpdates.map((p) => p.category).filter(Boolean)))],
    [pibUpdates]
  );

  const filteredIe = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ieArticles.filter((a) => {
      if (ieSection !== 'All' && a.section !== ieSection) return false;
      if (subjectFilter !== 'All' && a.subject !== subjectFilter) return false;
      if (hotspotOnly && !a.pyqHotFlag) return false;
      if (!q) return true;
      return `${a.title} ${a.summary} ${a.subject} ${a.paper} ${a.microTopicTitle} ${(a.prelimsFacts || []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [ieArticles, ieSection, subjectFilter, hotspotOnly, search]);

  const filteredPib = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pibUpdates.filter((p) => {
      if (pibCat !== 'All' && p.category !== pibCat) return false;
      if (subjectFilter !== 'All' && p.subject !== subjectFilter) return false;
      if (hotspotOnly && !p.prelimsHotFlag) return false;
      if (!q) return true;
      return `${p.headline} ${p.ministry} ${p.subject} ${(p.metricsOrFacts || []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [pibUpdates, pibCat, subjectFilter, hotspotOnly, search]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (catFilter !== 'All' && it.category !== catFilter) return false;
      if (subjectFilter !== 'All' && it.subject !== subjectFilter) return false;
      if (hotspotOnly && !it.pyqHotFlag) return false;
      if (!q) return true;
      return (
        it.title.toLowerCase().includes(q) ||
        it.summary.toLowerCase().includes(q) ||
        it.source.toLowerCase().includes(q) ||
        it.microTopicTitle.toLowerCase().includes(q)
      );
    });
  }, [items, catFilter, subjectFilter, hotspotOnly, search]);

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
        notify?.(
          `Synced ${json.newspaperDigest?.totalArticles || 0} Indian Express articles, ${json.pibAndBudgetUpdates?.length || 0} PIB/Budget updates & ${json.totalItems} MCQs.`
        );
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
          Daily Newspaper · Indian Express (Raw + Analyzed), PIB, Union Budget &amp; Prelims Hotspots
        </div>
        <h2 className="hero-title">Daily Newspaper, PIB &amp; Current Affairs Intelligence</h2>
        <div className="hero-meta">
          Automatically pulls Indian Express daily sections, PIB releases, and Union Budget / RBI updates every morning at 10:00 AM IST — tagging each with Subject, GS Paper, Prelims Pointers, Mains Takeaway, and past-year UPSC Prelims Hotspot signals.
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            className="btn btn-sm"
            style={{ background: '#fff', color: '#312e81', borderColor: '#fff' }}
            onClick={handleRefreshLive}
            disabled={refreshing}
          >
            <RefreshCw size={14} /> {refreshing ? 'Pulling Newspaper & PIB...' : 'Pull Today’s Newspaper, PIB & Budget'}
          </button>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}>
            {readCount} / {items.length} MCQs Done ({pct}%)
          </span>
          <span className="tag" style={{ background: 'rgba(254,243,199,0.22)', color: '#fef3c7', borderColor: 'rgba(252,211,77,0.45)' }}>
            <Flame size={12} /> {ieArticles.filter((a) => a.pyqHotFlag).length} Prelims PYQ Hotspots Flagged
          </span>
          <span className="tag" style={{ background: 'rgba(16,185,129,0.22)', color: '#d1fae5', borderColor: 'rgba(52,211,153,0.4)' }}>
            Auto-Refreshed Daily at 10:00 AM IST
          </span>
        </div>
      </div>

      {/* Primary Section Tabs */}
      <div className="tabs">
        <button className={`tab-btn ${hubTab === 'newspaper' ? 'active' : ''}`} onClick={() => setHubTab('newspaper')}>
          <Newspaper size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Daily Newspaper · Indian Express ({ieArticles.length})
        </button>
        <button className={`tab-btn ${hubTab === 'pib' ? 'active' : ''}`} onClick={() => setHubTab('pib')}>
          <Landmark size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          PIB, Budget &amp; Govt Updates ({pibUpdates.length})
        </button>
        <button className={`tab-btn ${hubTab === 'mcqs' ? 'active' : ''}`} onClick={() => setHubTab('mcqs')}>
          <Sparkles size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Prospective MCQs &amp; Feeds ({items.length})
        </button>
        <button className={`tab-btn ${hubTab === 'magazines' ? 'active' : ''}`} onClick={() => setHubTab('magazines')}>
          <BookMarked size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          IE Digital+ Magazines ({magazines.length})
        </button>
      </div>

      {/* Shared Search + Subject + PYQ Hotspot Bar */}
      {hubTab !== 'magazines' && (
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--muted)' }} />
              <input
                className="input"
                style={{ width: '100%', paddingLeft: 34 }}
                placeholder="Search articles, ministries, schemes, articles of Constitution, or PYQ hotspots..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="select" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              {subjects.map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All Subjects' : s}</option>
              ))}
            </select>
            <button
              type="button"
              className={`btn btn-sm ${hotspotOnly ? 'btn-primary' : ''}`}
              onClick={() => setHotspotOnly((v) => !v)}
            >
              <Flame size={13} /> {hotspotOnly ? 'Showing Prelims Hotspots' : 'Prelims Hotspots Only'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: DAILY INDIAN EXPRESS NEWSPAPER (ANALYZED + RAW COLLAPSIBLE) */}
      {hubTab === 'newspaper' && (
        <div className="stack">
          <div className="tabs" style={{ marginBottom: 0 }}>
            {ieSectionsList.map((sec) => (
              <button
                key={sec}
                className={`tab-btn ${ieSection === sec ? 'active' : ''}`}
                onClick={() => setIeSection(sec)}
              >
                {sec}
              </button>
            ))}
          </div>

          {filteredIe.length === 0 ? (
            <div className="card">
              <div className="small muted">No matching newspaper articles. Click “Pull Today’s Newspaper, PIB &amp; Budget” above or reset filters.</div>
            </div>
          ) : (
            filteredIe.map((art) => (
              <article
                key={art.id}
                className={`news-digest-card ${art.pyqHotFlag ? 'is-hotspot' : ''}`}
              >
                <div className="card-header" style={{ marginBottom: 2 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="meta-line" style={{ marginBottom: 6 }}>
                      <span className="tag tag-primary">{art.paper}</span>
                      <span className="tag tag-sky">{art.subject}</span>
                      <span className="tag">{art.section}</span>
                      {art.pubDate && <span className="tag">{art.pubDate}</span>}
                      {art.pyqHotFlag && (
                        <span className="pyq-hotspot-pill">
                          <Flame size={12} /> Prelims PYQ Hotspot
                        </span>
                      )}
                    </div>
                    <h3 style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.35, margin: 0 }}>{art.title}</h3>
                    <div className="meta-line" style={{ marginTop: 4 }}>
                      <TrendingUp size={13} color="#4f46e5" />
                      <span>Syllabus Mapping: <strong>{art.microTopicTitle}</strong></span>
                      {art.pyqHotLabel && <span style={{ color: '#92400e', fontWeight: 600 }}> · {art.pyqHotLabel}</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
                    {onOpenTopicDiscussion && art.microTopicId && (
                      <button className="btn btn-sm" onClick={() => onOpenTopicDiscussion(art.microTopicId)}>
                        Topic Notes
                      </button>
                    )}
                    {art.url && (
                      <a href={art.url} target="_blank" rel="noreferrer" className="btn btn-sm">
                        Indian Express <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>

                {/* SuperKalam-style Structured Digest */}
                <div style={{ display: 'grid', gap: 8, background: 'rgba(248, 250, 252, 0.9)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px' }}>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: '#4338ca', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
                      Quick UPSC Prelims Pointers
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4, fontSize: 13.2, color: 'var(--ink)' }}>
                      {(art.prelimsFacts || []).map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  {art.mainsTakeaway && (
                    <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 8, fontSize: 13, color: 'var(--ink-secondary)' }}>
                      <strong style={{ color: '#065f46' }}>Mains &amp; Editorial Angle: </strong>
                      {art.mainsTakeaway}
                    </div>
                  )}
                </div>

                {/* Collapsible Details by Default: Matched PYQs + Raw Article Text */}
                <div style={{ display: 'grid', gap: 8 }}>
                  {art.matchedPyqs?.length > 0 && (
                    <CollapsibleSection
                      defaultOpen={false}
                      title={`Linked Past Prelims Question Pattern (${art.matchedPyqs.length})`}
                      badge="PYQ Evidence"
                      bodyStyle={{ marginTop: 10, paddingTop: 10 }}
                    >
                      <div style={{ display: 'grid', gap: 8 }}>
                        {art.matchedPyqs.map((pq, idx) => (
                          <div key={idx} style={{ fontSize: 12.5, padding: '8px 10px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                            <strong>UPSC Prelims {pq.year} · {pq.subject}:</strong> {pq.question}
                          </div>
                        ))}
                      </div>
                    </CollapsibleSection>
                  )}

                  {art.rawText && (
                    <CollapsibleSection
                      defaultOpen={false}
                      title={`Read Raw Indian Express Article (${art.rawParagraphCount || 1} paragraphs extracted)`}
                      badge="Raw Newspaper Text"
                      icon={<FileText size={14} color="#64748b" />}
                      bodyStyle={{ marginTop: 10, paddingTop: 10 }}
                    >
                      <div className="raw-article-box">{art.rawText}</div>
                    </CollapsibleSection>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB 2: PIB, UNION BUDGET & GOVT UPDATES */}
      {hubTab === 'pib' && (
        <div className="stack">
          <div className="tabs" style={{ marginBottom: 0 }}>
            {pibCatsList.map((c) => (
              <button key={c} className={`tab-btn ${pibCat === c ? 'active' : ''}`} onClick={() => setPibCat(c)}>
                {c}
              </button>
            ))}
          </div>

          {filteredPib.map((p) => (
            <article key={p.id} className={`news-digest-card ${p.prelimsHotFlag ? 'is-hotspot' : ''}`}>
              <div className="card-header" style={{ marginBottom: 4 }}>
                <div>
                  <div className="meta-line" style={{ marginBottom: 6 }}>
                    <span className="tag tag-emerald">{p.ministry}</span>
                    <span className="tag tag-primary">{p.category}</span>
                    <span className="tag tag-amber">{p.paper} · {p.subject}</span>
                    {p.pubDate && <span className="tag">{p.pubDate}</span>}
                    {p.prelimsHotFlag && (
                      <span className="pyq-hotspot-pill">
                        <Flame size={12} /> Prelims Hotspot
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: 16.5, fontWeight: 800, margin: 0 }}>{p.headline}</h3>
                  {p.pyqHotLabel && (
                    <div className="small" style={{ color: '#92400e', fontWeight: 600, marginTop: 4 }}>
                      {p.pyqHotLabel}
                    </div>
                  )}
                </div>
                {p.url && (
                  <a href={p.url} target="_blank" rel="noreferrer" className="btn btn-sm">
                    Official Link <ExternalLink size={12} />
                  </a>
                )}
              </div>

              <ul style={{ margin: '2px 0 6px', paddingLeft: 18, display: 'grid', gap: 4, fontSize: 13.2, color: 'var(--ink)' }}>
                {(p.metricsOrFacts || []).map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
              {p.mainsTakeaway && (
                <div className="small muted" style={{ padding: '7px 10px', borderRadius: 8, background: 'var(--bg)' }}>
                  <strong>GS Integration:</strong> {p.mainsTakeaway}
                </div>
              )}

              {p.rawText && (
                <CollapsibleSection
                  defaultOpen={false}
                  title="Read Raw PIB / Govt Release Text"
                  badge="Raw Official Text"
                  bodyStyle={{ marginTop: 10, paddingTop: 10 }}
                >
                  <div className="raw-article-box">{p.rawText}</div>
                </CollapsibleSection>
              )}
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: PROSPECTIVE PRELIMS MCQs & RSS FEEDS */}
      {hubTab === 'mcqs' && (
        <div className="stack">
          <div className="tabs" style={{ marginBottom: 0 }}>
            {categories.map((c) => (
              <button key={c} className={`tab-btn ${catFilter === c ? 'active' : ''}`} onClick={() => setCatFilter(c)}>
                {c}
              </button>
            ))}
          </div>

          {filtered.slice(0, 50).map((it) => {
            const isRead = Boolean(caRead[it.id]);
            const mcq = it.mcq;
            const chosen = mcq ? mcqSelections[mcq.mcqId] : null;
            return (
              <article key={it.id} className="mcq-card" style={{ borderLeft: isRead ? '4px solid var(--emerald)' : '4px solid var(--primary)' }}>
                <div className="card-header" style={{ marginBottom: 8 }}>
                  <div>
                    <div className="meta-line" style={{ marginBottom: 6 }}>
                      <span className="tag tag-primary">{it.source}</span>
                      <span className="tag tag-sky">{it.category}</span>
                      <span className="tag tag-amber">{it.paper} · {it.subject}</span>
                      {it.pubDate && <span className="tag">{it.pubDate}</span>}
                      {it.pyqHotFlag && (
                        <span className="pyq-hotspot-pill">
                          <Flame size={11} /> PYQ Hotspot
                        </span>
                      )}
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

                <p style={{ fontSize: 13.8, color: 'var(--ink-secondary)', marginBottom: 10 }}>{it.summary}</p>

                {mcq && (
                  <CollapsibleSection
                    defaultOpen={Boolean(chosen)}
                    title={`Prospective UPSC Prelims MCQ (${mcq.mcqId})`}
                    badge={chosen ? `Selected ${chosen.toUpperCase()}` : 'Solve Statement Question'}
                    icon={<Sparkles size={14} color="#4f46e5" />}
                    bodyStyle={{ marginTop: 10, paddingTop: 10 }}
                  >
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
                  </CollapsibleSection>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* TAB 4: INDIAN EXPRESS DIGITAL PLUS MAGAZINES */}
      {hubTab === 'magazines' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <BookMarked size={17} color="#4f46e5" /> Indian Express Digital Plus Magazines ({magazines.length} Issues)
              </h3>
              <div className="meta-line">
                Extracted monthly special issues &amp; investigative reports mapped to GS topics (Cloud Drive enabled)
              </div>
            </div>
            <a href="https://indianexpress.com/digital-plus/" target="_blank" rel="noreferrer" className="btn btn-sm">
              Open Digital Plus Portal <ExternalLink size={12} />
            </a>
          </div>
          <div className="grid-3">
            {magazines.map((m) => (
              <div key={m.id} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="tag tag-primary">{m.paper}</span>
                  <span className="tag">{m.date}</span>
                  {m.pages > 0 && <span className="tag tag-emerald">{m.pages}p · {m.sizeMB} MB</span>}
                </div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>{m.title}</div>
                <p style={{ fontSize: 12.5, margin: 0, color: 'var(--muted)' }}>{m.excerpt?.slice(0, 145)}...</p>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                  <a href={docHref(m.offlineUrl, m.remoteUrl || m.pdfUrl)} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
                    Read PDF <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
