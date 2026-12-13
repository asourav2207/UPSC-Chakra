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
  Sparkles,
  FileText,
  Layers,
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
  referenceBooks,
  sarrthi,
  state,
  onToggleHistPillar,
  onInspectSource,
  onDrillPyqs,
}) {
  const [subTab, setSubTab] = useState('modules');
  const [pyqSearch, setPyqSearch] = useState('');
  const [paperFilter, setPaperFilter] = useState('All');
  const [mapEraFilter, setMapEraFilter] = useState('All');
  const [sshSearch, setSshSearch] = useState('');
  const [expandedModuleRefs, setExpandedModuleRefs] = useState({});

  const modules = historyData?.modules || [];
  const papers = historyData?.papers || [];
  const pyqs = historyData?.pyqs || [];
  const ncerts = historyData?.ncertExtracts || [];
  const ssh = historyData?.selfStudyHistoryNotes || {};
  const sshTopics = historyData?.selfStudyTopics || [];
  const downloadedTopperNotes = historyData?.downloadedTopperNotes || [];
  const toppers = historyData?.topperInsights || [];
  const tgNotes = historyData?.telegramNotes || [];
  const mapSites = historyData?.mapSites || [];
  const histPillarDone = state.histPillarDone || {};

  // Match split reference book chapters cleanly to History Optional modules
  const moduleRefMap = useMemo(() => {
    const chs = referenceBooks?.chapters || [];
    const map = {};
    for (const m of modules) {
      map[m.id] = chs.filter((c) => {
        const b = `${c.bookTitle} ${c.subject} ${c.title}`.toLowerCase();
        if (m.id === 'HIST-P1-ANC') {
          return /ancient|art\s*&\s*culture|history/i.test(b) && (/harappa|vedic|buddh|jain|maurya|gupta|post-maurya|sangam|chola|ancient|class 12.*themes.*i|part i/i.test(b) || /2\. ancient/i.test(c.bookTitle));
        }
        if (m.id === 'HIST-P1-MED') {
          return /medieval|art\s*&\s*culture|bhakti|sultanate|mughal|vijayanagara|maratha|chola/i.test(b);
        }
        if (m.id === 'HIST-P2-MOD') {
          return /modern india|freedom|national movement|1857|gandhi|british|colonial/i.test(b);
        }
        if (m.id === 'HIST-P2-WLD') {
          return /world|enlightenment|industrial|french|russian|world war|cold war|decolon/i.test(b);
        }
        return false;
      });
    }
    return map;
  }, [modules, referenceBooks]);

  const sarrthiModernHandouts = useMemo(() => {
    return (sarrthi?.items || [])
      .filter((x) => x.subject === 'Modern Indian History' && x.offlinePdf)
      .slice(0, 24);
  }, [sarrthi]);

  const filteredPyqs = useMemo(() => {
    const q = pyqSearch.trim().toLowerCase();
    return pyqs.filter((item) => {
      if (paperFilter !== 'All' && item.paper !== paperFilter) return false;
      if (!q) return true;
      return item.question.toLowerCase().includes(q) || String(item.year).includes(q);
    });
  }, [pyqs, paperFilter, pyqSearch]);

  const filteredMaps = useMemo(() => {
    if (mapEraFilter === 'All') return mapSites;
    return mapSites.filter((m) => m.period === mapEraFilter);
  }, [mapSites, mapEraFilter]);

  const filteredSshTopics = useMemo(() => {
    const q = sshSearch.trim().toLowerCase();
    if (!q) return sshTopics;
    return sshTopics.filter((t) =>
      `${t.period} ${t.title} ${t.summary}`.toLowerCase().includes(q)
    );
  }, [sshTopics, sshSearch]);

  const totalPillarSlots = modules.length * HIST_PILLARS.length;
  const completedPillarSlots = modules.reduce(
    (s, m) => s + HIST_PILLARS.filter((p) => histPillarDone[`${m.id}:${p.key}`]).length,
    0
  );
  const overallPct = totalPillarSlots ? Math.round((completedPillarSlots / totalPillarSlots) * 100) : 0;

  return (
    <div className="section-stack">
      <div className="hero-card">
        <div className="hero-eyebrow">
          UPSC CSE Optional Paper I &amp; II · 500 Marks Dedicated Command Hub
        </div>
        <h2 className="hero-title">History Optional 360° Workspace</h2>
        <div className="hero-meta">
          Full Ancient, Medieval, Modern &amp; World History coverage: Rank 1–14 topper handwritten &amp; digital notes (Shruti Sharma AIR 1, Nausheen AIR 9, Surabhi Yadav AIR 14, Deeksha AIR 44), SelfStudyHistory solved briefs &amp; map dossiers, split reference chapters, 390 official PYQs, and Telegram resources.
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.24)' }}>
            Mastery: {overallPct}% ({completedPillarSlots}/{totalPillarSlots} pillars)
          </span>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.24)' }}>
            {downloadedTopperNotes.length} Topper Note PDFs · {sshTopics.length} Solved SSH Briefs · {papers.length} UPSC Papers · {pyqs.length} PYQs
          </span>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'modules' ? 'active' : ''}`} onClick={() => setSubTab('modules')}>
          <Landmark size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Syllabus &amp; Modules ({modules.length})
        </button>
        <button className={`tab-btn ${subTab === 'notes' ? 'active' : ''}`} onClick={() => setSubTab('notes')}>
          <Award size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Topper Notes, SSH &amp; Telegram ({downloadedTopperNotes.length + toppers.length})
        </button>
        <button className={`tab-btn ${subTab === 'maps' ? 'active' : ''}`} onClick={() => setSubTab('maps')}>
          <MapPin size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Maps &amp; Historiography ({mapSites.length})
        </button>
        <button className={`tab-btn ${subTab === 'pyqs' ? 'active' : ''}`} onClick={() => setSubTab('pyqs')}>
          <HelpCircle size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Official Papers &amp; PYQs ({pyqs.length})
        </button>
        <button className={`tab-btn ${subTab === 'ncert' ? 'active' : ''}`} onClick={() => setSubTab('ncert')}>
          <BookOpen size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> NCERT Extracts ({ncerts.length})
        </button>
      </div>

      {subTab === 'modules' && (
        <div className="section-stack">
          {modules.map((m) => {
            const doneCount = HIST_PILLARS.filter((p) => histPillarDone[`${m.id}:${p.key}`]).length;
            const modPct = Math.round((doneCount / HIST_PILLARS.length) * 100);
            const matchedRefs = moduleRefMap[m.id] || [];
            const isExp = Boolean(expandedModuleRefs[m.id]);
            const shownRefs = isExp ? matchedRefs : matchedRefs.slice(0, 8);
            const modTopperNotes = m.topperNotes || [];
            const modValueAdds = m.valueAdditions || [];
            const modSsh = m.selfStudyTopics || [];

            return (
              <div key={m.id} className="card">
                <div className="card-header">
                  <div>
                    <span className="tag tag-primary" style={{ marginBottom: 6 }}>{m.paper}</span>
                    <h3 style={{ fontSize: 18, fontWeight: 700 }}>{m.title}</h3>
                  </div>
                  <span className={`tag ${modPct >= 80 ? 'tag-emerald' : 'tag-amber'}`}>{modPct}% Done</span>
                </div>

                <div className="grid-2" style={{ gap: 16, fontSize: 13.5, marginBottom: 16 }}>
                  <div style={{ background: 'var(--bg)', padding: 16, borderRadius: 12 }}>
                    <strong>Standard Books &amp; Historiography Anchors:</strong>
                    <ul style={{ margin: '6px 0', paddingLeft: 18, lineHeight: 1.6 }}>
                      {m.books.map((b, i) => <li key={i}>{b}</li>)}
                    </ul>
                  </div>
                  <div style={{ background: 'var(--bg)', padding: 16, borderRadius: 12 }}>
                    <strong>Topper Historiography &amp; Map Edge:</strong>
                    <p style={{ marginTop: 6 }}>{m.topperTip}</p>
                    <p style={{ marginTop: 6, color: 'var(--primary)' }}><strong>Focus:</strong> {m.mapFocus}</p>
                  </div>
                </div>

                {/* Clickable Topper Notes + Value-Add Pointers for This Module */}
                {(modTopperNotes.length > 0 || modValueAdds.length > 0) && (
                  <div style={{ background: 'var(--primary-soft)', border: '1px solid var(--primary-border)', borderRadius: 12, padding: '16px 18px', marginBottom: 16 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--primary)', marginBottom: 8 }}>
                      <Sparkles size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      Topper Notes &amp; Extracted Value Additions ({modTopperNotes.length} Notes · {modValueAdds.length} Pointers)
                    </div>
                    {modTopperNotes.length > 0 && (
                      <div className="source-chip-grid" style={{ marginBottom: 10 }}>
                        {modTopperNotes.map((tn) => (
                          <div key={tn.id || tn.filename} className="source-chip">
                            <button type="button" className="source-chip-main" onClick={() => onInspectSource?.(tn)}>
                              <Award size={13} color="#4f46e5" />
                              <span>{tn.title}</span>
                            </button>
                            {docHref(tn.offlineUrl, tn.remoteUrl) && (
                              <a href={docHref(tn.offlineUrl, tn.remoteUrl)} target="_blank" rel="noreferrer" className="source-chip-pdf">PDF</a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {modValueAdds.length > 0 && (
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-secondary)', display: 'grid', gap: 6 }}>
                        {modValueAdds.slice(0, 6).map((va, vi) => (
                          <li key={vi}>
                            <strong>{va.topper}:</strong> {va.pointer}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {/* Clickable Split Reference Book Chapters */}
                {matchedRefs.length > 0 && (
                  <div style={{ marginBottom: 16, padding: '14px 16px', background: 'var(--bg)', borderRadius: 12, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                        <BookOpen size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} color="#059669" />
                        Clickable Split Reference Chapters &amp; Insights ({matchedRefs.length} Chapters)
                      </div>
                      {matchedRefs.length > 8 && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setExpandedModuleRefs((p) => ({ ...p, [m.id]: !p[m.id] }))}
                        >
                          {isExp ? 'Collapse Chapters' : `Show All ${matchedRefs.length}`}
                        </button>
                      )}
                    </div>
                    <div className="source-chip-grid">
                      {shownRefs.map((ch) => (
                        <div key={ch.id} className="source-chip source-chip-ref">
                          <button type="button" className="source-chip-main" onClick={() => onInspectSource?.(ch)}>
                            <Layers size={12} color="#059669" />
                            <span><strong>{ch.bookTitle.split('—')[0].trim()}</strong> · Ch.{ch.chNum}: {ch.title}</span>
                          </button>
                          {docHref(ch.offlineUrl, ch.portalUrl) && (
                            <a href={docHref(ch.offlineUrl, ch.portalUrl)} target="_blank" rel="noreferrer" className="source-chip-pdf">PDF</a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Modern India Sarrthi Class Handouts cross-link */}
                {m.id === 'HIST-P2-MOD' && sarrthiModernHandouts.length > 0 && (
                  <div style={{ marginBottom: 16, padding: '14px 16px', background: 'var(--bg)', borderRadius: 12, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)', marginBottom: 8 }}>
                      <FileText size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} color="#4f46e5" />
                      Aligned Sarrthi Modern India Class Handouts &amp; PYQ Sheets ({sarrthiModernHandouts.length})
                    </div>
                    <div className="source-chip-grid">
                      {sarrthiModernHandouts.slice(0, 12).map((sh) => (
                        <div key={sh.id} className="source-chip">
                          <button type="button" className="source-chip-main" onClick={() => onInspectSource?.({ ...sh, title: sh.name, offlineUrl: sh.offlinePdf })}>
                            <span>{sh.name}</span>
                          </button>
                          {docHref(sh.offlinePdf, sh.portalUrl || sh.url) && (
                            <a href={docHref(sh.offlinePdf, sh.portalUrl || sh.url)} target="_blank" rel="noreferrer" className="source-chip-pdf">PDF</a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SelfStudyHistory Topic Briefs in Module */}
                {modSsh.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)', marginBottom: 8 }}>
                      SelfStudyHistory Solved Topic Briefs ({modSsh.length})
                    </div>
                    <div className="pill-row">
                      {modSsh.slice(0, 10).map((st, si) => (
                        <a key={si} href={st.url} target="_blank" rel="noreferrer" className="tag tag-sky">
                          {st.title} <ExternalLink size={11} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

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
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.65, marginTop: 12, color: 'var(--ink-secondary)' }}>
                {historyData?.officialSyllabus?.text || 'Syllabus loaded'}
              </pre>
            </details>
          </div>
        </div>
      )}

      {subTab === 'notes' && (
        <div className="section-stack">
          {/* Downloaded History Optional Topper Notes PDFs */}
          {downloadedTopperNotes.length > 0 && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title"><Award size={18} color="#4f46e5" /> Downloaded History Optional Topper Notes &amp; Answer Copies ({downloadedTopperNotes.length} PDFs)</h3>
                  <div className="small muted" style={{ marginTop: 3 }}>
                    Shruti Sharma (AIR 1, 2021), Nausheen (AIR 9, 2023), Surabhi Yadav (AIR 14, 2025), Deeksha Chourasiya (AIR 44, 2025) &amp; CivilsDaily Value-Add Compilations
                  </div>
                </div>
              </div>
              <div className="stack" style={{ gap: 12 }}>
                {downloadedTopperNotes.map((tn) => (
                  <div key={tn.id} className="resource-insight-row">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pill-row" style={{ marginBottom: 5 }}>
                        <span className="tag tag-primary">{tn.topper}</span>
                        <span className="tag tag-sky">{tn.period}</span>
                        {tn.pageCount ? <span className="tag mono">{tn.pageCount} pp · {tn.sizeMB} MB</span> : null}
                      </div>
                      <h4 style={{ margin: '0 0 5px', fontSize: 15, color: 'var(--ink)' }}>{tn.title}</h4>
                      {tn.coreSummary && (
                        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
                          {tn.coreSummary}
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onInspectSource?.(tn)}>
                        <Sparkles size={13} /> Insights &amp; Extracts
                      </button>
                      {docHref(tn.offlineUrl, tn.remoteUrl) && (
                        <a href={docHref(tn.offlineUrl, tn.remoteUrl)} target="_blank" rel="noreferrer" className="btn btn-sm">
                          Open PDF <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Topper Copy Showcase Cards */}
          <div className="grid-2">
            {toppers.map((tp, idx) => (
              <div key={idx} className="card">
                <h3 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 6 }}>{tp.name}</h3>
                <p style={{ fontSize: 13.5, lineHeight: 1.6 }}>{tp.highlight}</p>
                <div className="stack" style={{ gap: 8, marginTop: 12 }}>
                  {(tp.offlineCopies || []).map((c) => (
                    <a key={c.filename} href={docHref(c.url, c.remoteUrl)} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ justifyContent: 'space-between' }}>
                      <span>{c.title}</span>
                      <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Extracted SelfStudyHistory Solved Articles */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title"><MapPin size={17} color="#059669" /> SelfStudyHistory Solved Topics, Historiography &amp; Map Guides ({filteredSshTopics.length})</h3>
                <div className="small muted" style={{ marginTop: 3 }}>
                  Full scraped topic summaries &amp; pointers across Ancient, Medieval, Modern, World History &amp; Maps
                </div>
              </div>
              <input
                className="input"
                style={{ width: 260 }}
                placeholder="Filter SelfStudyHistory topics..."
                value={sshSearch}
                onChange={(e) => setSshSearch(e.target.value)}
              />
            </div>

            {filteredSshTopics.length > 0 ? (
              <div className="stack" style={{ gap: 12, marginBottom: 18 }}>
                {filteredSshTopics.slice(0, 40).map((art, ai) => (
                  <div key={ai} className="resource-insight-row">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pill-row" style={{ marginBottom: 4 }}>
                        <span className="tag tag-emerald">{art.period}</span>
                      </div>
                      <h4 style={{ margin: '2px 0 6px', fontSize: 15, color: 'var(--ink)' }}>{art.title}</h4>
                      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
                        {art.summary}
                      </p>
                    </div>
                    <a href={art.url} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ flexShrink: 0 }}>
                      Read Full <ExternalLink size={12} />
                    </a>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="grid-2">
              {Object.entries(ssh).map(([era, posts]) => (
                <div key={era} style={{ background: 'var(--bg)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                  <h4 style={{ textTransform: 'capitalize', fontSize: 15, marginBottom: 10 }}>{era} Archive ({posts.length})</h4>
                  <div className="stack" style={{ gap: 8 }}>
                    {posts.slice(0, 8).map((p) => (
                      <a key={p.id} href={p.url} target="_blank" rel="noreferrer" style={{ fontSize: 13, fontWeight: 600 }}>
                        • {p.title}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scrubbed Telegram Posts & Resource Links */}
          {tgNotes.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title"><Award size={17} color="#4f46e5" /> Scrubbed Topper Telegram Pointers &amp; Channel Resources ({tgNotes.length})</h3>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                {tgNotes.slice(0, 24).map((t, i) => (
                  <div key={i} style={{ padding: 14, borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    <div className="pill-row" style={{ marginBottom: 6 }}>
                      <span className="tag tag-primary">{t.channel}</span>
                      {t.author && <span className="tag tag-sky">{t.author}</span>}
                      {t.docTitle && <span className="tag tag-emerald">{t.docTitle}</span>}
                      {t.postUrl && (
                        <a href={t.postUrl} target="_blank" rel="noreferrer" className="tag" style={{ fontWeight: 700 }}>
                          View Post <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                    <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0, color: 'var(--ink-secondary)' }}>{t.text}</p>
                    {(t.links || []).length > 0 && (
                      <div className="pill-row" style={{ marginTop: 8 }}>
                        {t.links.map((lk, li) => (
                          <a key={li} href={lk} target="_blank" rel="noreferrer" className="btn btn-sm">
                            Resource Link {li + 1} <ExternalLink size={11} />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'maps' && (
        <div className="section-stack">
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title"><MapPin size={18} color="#4f46e5" /> Paper I Question 1 (50 Marks): Historical Map &amp; Site Dossiers ({filteredMaps.length})</h3>
                <div className="small muted" style={{ marginTop: 3 }}>
                  Each 2.5-mark site requires accurate location + ~30-word archaeological/historical significance &amp; excavator citation.
                </div>
              </div>
              <select className="select" value={mapEraFilter} onChange={(e) => setMapEraFilter(e.target.value)}>
                <option value="All">All Eras ({mapSites.length})</option>
                <option value="Prehistory / Palaeolithic / Neolithic">Prehistory / Neolithic</option>
                <option value="Harappan / Chalcolithic">Harappan / Chalcolithic</option>
                <option value="Mauryan / Ashokan Edicts">Mauryan / Ashokan Edicts</option>
                <option value="Buddhist / Cave / Coin / Port Sites">Buddhist / Ports / Capitals</option>
                <option value="Early Medieval Temples / Medieval Capitals">Medieval Temples &amp; Capitals</option>
              </select>
            </div>
            <div className="grid-2" style={{ gap: 14 }}>
              {filteredMaps.map((site, si) => (
                <div key={si} style={{ padding: '16px 18px', borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <div className="pill-row" style={{ marginBottom: 6 }}>
                    <span className="tag tag-primary">{site.period}</span>
                    <span className="tag tag-sky">{site.state}</span>
                  </div>
                  <h4 style={{ margin: '0 0 6px', fontSize: 15.5, color: 'var(--ink)' }}>{site.site}</h4>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
                    {site.significance}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'pyqs' && (
        <div className="section-stack">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><FileArchive size={16} /> Official UPSC History Optional Papers ({papers.length})</h3>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {papers.map((p) => (
                <a key={p.filename} href={docHref(p.offlineUrl, p.remoteUrl || p.officialUrl)} target="_blank" rel="noreferrer" className="btn btn-sm">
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

          <div className="section-stack">
            {filteredPyqs.slice(0, 80).map((q) => (
              <div key={q.id} className="card" style={{ padding: '20px 24px' }}>
                <div className="meta-line" style={{ marginBottom: 8 }}>
                  <span className="tag tag-primary">{q.year}</span>
                  <span className="tag tag-sky">{q.paper}</span>
                  {docHref(q.offlinePdf, q.remoteUrl || q.officialUrl) && (
                    <a href={docHref(q.offlinePdf, q.remoteUrl || q.officialUrl)} target="_blank" rel="noreferrer" className="tag tag-emerald">
                      Open Paper PDF <ExternalLink size={11} />
                    </a>
                  )}
                </div>
                <div style={{ fontSize: 15, lineHeight: 1.68, fontWeight: 500, color: 'var(--ink)' }}>{q.question}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'ncert' && (
        <div className="section-stack">
          {ncerts.map((nc) => (
            <div key={nc.id} className="card">
              <div className="card-header" style={{ marginBottom: 8 }}>
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span className="tag tag-primary">{nc.bookTitle}</span>
                    <span className="tag tag-sky">Chapter {nc.chapterNum}</span>
                    <span className="tag">{nc.pages} Pages</span>
                  </div>
                  <h4 style={{ fontSize: 16, fontWeight: 700 }}>{nc.title}</h4>
                </div>
                {docHref(nc.offlineUrl, nc.portalUrl || nc.sourceUrl) && (
                  <a href={docHref(nc.offlineUrl, nc.portalUrl || nc.sourceUrl)} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
                    Open NCERT PDF <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <p style={{ fontSize: 14, lineHeight: 1.65, background: 'var(--bg)', padding: '14px 16px', borderRadius: 10 }}>
                {nc.excerpt}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
