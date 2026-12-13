import React, { useMemo, useState } from 'react';
import {
  Search,
  BookOpen,
  Video,
  MessageSquareText,
  ExternalLink,
  Newspaper,
  Award,
  Sparkles,
  FileText,
  HelpCircle,
} from 'lucide-react';
import { docHref } from '../utils/scheduler';

export function TopicKnowledgePanels({ topic, referenceBooks, onDrillPyqs, onInspectSource }) {
  const [innerTab, setInnerTab] = useState('refbooks');
  if (!topic) return null;

  const refChapters = useMemo(() => {
    const idSet = new Set(topic.referenceChapters || []);
    const all = referenceBooks?.chapters || [];
    return all.filter(
      (c) => idSet.has(c.id) || c.primaryMicroTopicId === topic.id || (c.microTopicIds || []).includes(topic.id)
    );
  }, [topic, referenceBooks]);

  const sarrthiResources = topic.sarrthiResources || [];
  const alignedLectures = topic.alignedLectures || [];

  return (
    <div className="stack">
      {/* Synthesized Executive Knowledge Brief */}
      <div
        className="card"
        style={{ background: 'linear-gradient(125deg, #eef2ff 0%, #ffffff 78%)', borderColor: 'var(--primary-border)' }}
      >
        <div className="card-header" style={{ marginBottom: 10 }}>
          <div>
            <div className="meta-line" style={{ marginBottom: 4 }}>
              <span className="tag tag-primary">{topic.paper}</span>
              <span className="tag tag-sky">{topic.subject}</span>
              {topic.pairedWith && <span className="tag">Paired: {topic.pairedWith}</span>}
              <span className="tag tag-emerald">{topic.pyqCount} Linked PYQs</span>
            </div>
            <h3 style={{ fontSize: 19, fontWeight: 800 }}>{topic.title}</h3>
          </div>
          {onDrillPyqs && (
            <button className="btn btn-primary btn-sm" onClick={() => onDrillPyqs(topic.paper, topic.id)}>
              <HelpCircle size={14} /> Practice {topic.pyqCount} PYQs
            </button>
          )}
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--ink)', margin: '6px 0 10px' }}>{topic.synthesizedBrief}</p>
        {topic.studyDirective && (
          <div style={{ fontSize: 13, color: 'var(--ink-secondary)', background: 'rgba(255,255,255,0.75)', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--border)' }}>
            <strong>Topper Strategy Directive:</strong> {topic.studyDirective}
          </div>
        )}
      </div>

      {/* Knowledge Source Sub-Tabs */}
      <div className="tabs">
        <button className={`tab-btn ${innerTab === 'refbooks' ? 'active' : ''}`} onClick={() => setInnerTab('refbooks')}>
          <BookOpen size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Reference Chapters &amp; Insights ({refChapters.length})
        </button>
        <button className={`tab-btn ${innerTab === 'sarrthi' ? 'active' : ''}`} onClick={() => setInnerTab('sarrthi')}>
          <Video size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Sarrthi Lectures, Notes &amp; PDFs ({alignedLectures.length + sarrthiResources.length || topic.sarrthiTotal})
        </button>
        <button className={`tab-btn ${innerTab === 'ncert' ? 'active' : ''}`} onClick={() => setInnerTab('ncert')}>
          <BookOpen size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          NCERT Extracts ({topic.ncertExtracts?.length || 0})
        </button>
        <button className={`tab-btn ${innerTab === 'telegram' ? 'active' : ''}`} onClick={() => setInnerTab('telegram')}>
          <MessageSquareText size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Topper Telegram &amp; Copies ({(topic.topperTelegramNotes?.length || 0) + (topic.topperCopies?.length || 0)})
        </button>
        <button className={`tab-btn ${innerTab === 'ca' ? 'active' : ''}`} onClick={() => setInnerTab('ca')}>
          <Newspaper size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          PIB / CA / PT365 ({topic.currentAffairsAndPib?.length || 0})
        </button>
      </div>

      {innerTab === 'refbooks' && (
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <div>
                <h4 className="card-title">Indexed Reference Book Chapters &amp; Knowledge Base ({refChapters.length} Split PDFs)</h4>
                <div className="small muted" style={{ marginTop: 3 }}>
                  Click Insights &amp; DB Text for summaries, key concepts, Prelims facts, and Mains applications, or open any split chapter PDF directly.
                </div>
              </div>
            </div>
            {refChapters.length === 0 ? (
              <p>No split reference chapters mapped directly to this micro-topic yet.</p>
            ) : (
              <div className="stack" style={{ gap: 12 }}>
                {refChapters.map((ch) => (
                  <div key={ch.id} className="resource-insight-row">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pill-row" style={{ marginBottom: 6 }}>
                        <span className="tag tag-emerald">{ch.bookCategory}</span>
                        <span className="tag tag-sky">{ch.bookTitle}</span>
                        <span className="tag mono">Ch. {ch.chNum} · {ch.pageCount} pp · {ch.sizeMB} MB</span>
                      </div>
                      <h5 style={{ margin: '0 0 6px', fontSize: 15, color: 'var(--ink)' }}>{ch.title}</h5>
                      <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: '0 0 8px', color: 'var(--ink-secondary)' }}>
                        {ch.coreSummary}
                      </p>
                      {(ch.keyConcepts || []).length > 0 && (
                        <div className="pill-row">
                          {ch.keyConcepts.slice(0, 5).map((kc, kIdx) => (
                            <span key={kIdx} className="tag" style={{ fontSize: 11 }}>{kc}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onInspectSource?.(ch)}>
                        <Sparkles size={13} /> Insights &amp; DB Text
                      </button>
                      {docHref(ch.offlineUrl, ch.portalUrl) && (
                        <a href={docHref(ch.offlineUrl, ch.portalUrl)} target="_blank" rel="noreferrer" className="btn btn-sm">
                          <FileText size={13} /> Open Chapter PDF
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {innerTab === 'sarrthi' && (
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <h4 className="card-title">Topic-Wise Course Lectures, Notes &amp; Standard Books</h4>
              <span className="tag tag-sky">{topic.sarrthiUnits?.length || 0} Subject Units</span>
            </div>
            {Array.isArray(topic.bookChapters) && topic.bookChapters.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                {topic.bookChapters.map((ch, idx) => (
                  <span key={idx} className="tag tag-emerald">
                    <BookOpen size={12} /> {ch}
                  </span>
                ))}
              </div>
            )}
            {(sarrthiResources.length > 0 || alignedLectures.length > 0) && (
              <div className="stack" style={{ marginBottom: 16 }}>
                {sarrthiResources.length > 0 && (
                  <div style={{ border: '1px solid var(--primary-border)', background: 'var(--bg)', borderRadius: 12, padding: '16px 18px' }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10, color: 'var(--primary)' }}>
                      Downloaded &amp; Analyzed Sarrthi PDFs ({sarrthiResources.length} Notes / Handouts / Assignments / PYQs)
                    </div>
                    <div className="stack" style={{ gap: 10 }}>
                      {sarrthiResources.map((sr) => (
                        <div key={sr.id} className="resource-insight-row" style={{ background: 'var(--surface)' }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="pill-row" style={{ marginBottom: 4 }}>
                              <span className="tag tag-primary">{sr.kind}</span>
                              <span className="tag">{sr.subject} · {sr.unit}</span>
                              <span className="tag mono">{sr.pageCount} pp · {sr.sizeMB} MB</span>
                            </div>
                            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)' }}>{sr.title}</div>
                            {sr.coreSummary && (
                              <div className="small" style={{ color: 'var(--ink-secondary)', marginTop: 4, lineHeight: 1.55 }}>
                                {sr.coreSummary}
                              </div>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => onInspectSource?.(sr)}>
                              <Sparkles size={13} /> Insights
                            </button>
                            {docHref(sr.offlineUrl, sr.portalUrl) && (
                              <a href={docHref(sr.offlineUrl, sr.portalUrl)} target="_blank" rel="noreferrer" className="btn btn-sm">
                                <FileText size={13} /> Open PDF
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {alignedLectures.length > 0 && (
                  <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: '16px 18px' }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10, color: 'var(--ink)' }}>
                      Topic-Aligned Video Lectures + Attached Class Notes &amp; Tests ({alignedLectures.length})
                    </div>
                    <div className="stack" style={{ gap: 10 }}>
                      {alignedLectures.map((lec, li) => (
                        <div key={li} style={{ padding: '12px 14px', background: 'var(--bg)', borderRadius: 10 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                            <div>
                              <div className="pill-row" style={{ marginBottom: 4 }}>
                                <span className="tag tag-primary">{lec.subject}</span>
                                {lec.duration && <span className="tag">{lec.duration}</span>}
                                {lec.date && <span className="tag">{lec.date}</span>}
                              </div>
                              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)' }}>{lec.name}</div>
                              {lec.annotationSummary && (
                                <div className="small" style={{ color: 'var(--ink-secondary)', marginTop: 4 }}>{lec.annotationSummary}</div>
                              )}
                            </div>
                            {lec.url && (
                              <a href={lec.url} target="_blank" rel="noreferrer" className="btn btn-sm">
                                Portal <ExternalLink size={12} />
                              </a>
                            )}
                          </div>
                          {(lec.classNotes || []).length > 0 && (
                            <div className="source-chip-grid" style={{ marginTop: 8 }}>
                              {lec.classNotes.map((cn, cni) => (
                                <button key={cni} type="button" className="tag tag-emerald" style={{ cursor: 'pointer' }} onClick={() => onInspectSource?.(cn)}>
                                  <FileText size={12} /> {cn.title}
                                </button>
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
            {(topic.sarrthiUnits || []).length === 0 && sarrthiResources.length === 0 ? (
              <p>No course lectures mapped directly yet. Sync live batches in Syllabus, Courses &amp; Vault &rarr; Live Sync to ingest latest notes.</p>
            ) : (
              <div className="stack">
                {topic.sarrthiUnits.map((grp, gi) => (
                  <div key={gi} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: '14px 16px' }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10, color: 'var(--primary)' }}>
                      {grp.unit} ({grp.items.length} sessions)
                    </div>
                    <div className="stack" style={{ gap: 10 }}>
                      {grp.items.map((it, idx) => (
                        <div key={idx} style={{ padding: '10px 12px', background: 'var(--bg)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                          <div>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                              <span className="tag tag-primary">{it.kind || 'Lecture'}</span>
                              {it.date && <span className="tag">{it.date}</span>}
                              {it.duration && <span className="tag">{it.duration}</span>}
                              {it.complexity && <span className="tag tag-amber">{it.complexity}</span>}
                              {it.attachments && <span className="tag tag-emerald">Notes Attached</span>}
                            </div>
                            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{it.name}</div>
                            {it.subTopicsCovered && <div className="meta-line">{it.subTopicsCovered}</div>}
                            {it.preRead && <div className="meta-line"><strong>Pre-Read:</strong> {it.preRead} · <strong>Post-Action:</strong> {it.postAction}</div>}
                          </div>
                          {(it.offlinePdf || it.url) && (
                            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                              {it.offlinePdf && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => onInspectSource?.({ ...it, title: it.name, offlineUrl: it.offlinePdf, portalUrl: it.pdfUrl || it.url })}
                                >
                                  Notes &amp; PDF
                                </button>
                              )}
                              <a href={docHref(it.offlinePdf, it.url)} target="_blank" rel="noreferrer" className="btn btn-sm">
                                Source <ExternalLink size={12} />
                              </a>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {innerTab === 'ncert' && (
        <div className="stack">
          {(topic.ncertExtracts || []).length === 0 ? (
            <div className="card">No specific NCERT chapter mapped — refer to standard books: {(topic.primarySources || []).join(', ')}.</div>
          ) : (
            (topic.ncertExtracts || []).map((nc) => (
              <div key={nc.id} className="card">
                <div className="card-header" style={{ marginBottom: 8 }}>
                  <div>
                    <div className="meta-line" style={{ marginBottom: 4 }}>
                      <span className="tag tag-primary">{nc.bookTitle}</span>
                      <span className="tag tag-sky">Chapter {nc.chapterNum}</span>
                      <span className="tag">{nc.pages} Pages · {nc.sizeMB} MB</span>
                    </div>
                    <h4 style={{ fontSize: 15.5, fontWeight: 700 }}>{nc.title}</h4>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {(nc.offlineUrl || nc.portalUrl || nc.sourceUrl) && (
                      <a href={docHref(nc.offlineUrl, nc.portalUrl || nc.sourceUrl)} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
                        Open NCERT PDF <ExternalLink size={12} />
                      </a>
                    )}
                    {nc.sourceUrl && (
                      <a href={nc.sourceUrl} target="_blank" rel="noreferrer" className="btn btn-sm">
                        NCERT Official
                      </a>
                    )}
                  </div>
                </div>
                <p style={{ fontSize: 13.5, lineHeight: 1.65, background: 'var(--bg)', padding: '12px 14px', borderRadius: 10 }}>
                  {nc.excerpt}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {innerTab === 'telegram' && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <h4 className="card-title"><MessageSquareText size={16} /> Public Topper Telegram Notes (2022–2025)</h4>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              {(topic.topperTelegramNotes || []).map((p, idx) => (
                <div key={idx} style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="tag tag-primary">{p.channel}</span>
                    <span className="tag">{p.author}</span>
                    {p.date && <span className="tag">{p.date}</span>}
                  </div>
                  {p.docTitle && <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>PDF: {p.docTitle}</div>}
                  <p style={{ fontSize: 13, margin: 0 }}>{p.text}</p>
                  {p.postUrl && (
                    <a href={p.postUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, display: 'inline-block', marginTop: 6 }}>
                      View Original Post &rarr;
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h4 className="card-title"><Award size={16} /> Rank 1–10 Topper Value Additions &amp; Evaluated Copies</h4>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              {(topic.topperValueNotes || []).map((tv, idx) => (
                <div key={`tv-${idx}`} style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="tag tag-primary">{tv.topper}</span>
                      {tv.pageCount ? <span className="tag">{tv.pageCount} pp · {tv.sizeMB} MB</span> : null}
                    </div>
                    {docHref(tv.offlineUrl, tv.remoteUrl) && (
                      <a href={docHref(tv.offlineUrl, tv.remoteUrl)} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
                        Open Notes PDF <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>{tv.title}</div>
                  <p style={{ fontSize: 12.5, margin: 0, color: 'var(--ink-secondary)' }}>{tv.pointer}</p>
                </div>
              ))}
              {(topic.topperCopies || []).map((c, idx) => (
                <a key={idx} href={docHref(c.url, c.remoteUrl || c.url)} target="_blank" rel="noreferrer" className="timeline-slot" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span className="tag tag-primary">{c.topper} ({c.rank})</span>
                      <span className="tag">{c.paper}</span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{c.title}</div>
                  </div>
                  <ExternalLink size={15} color="#4f46e5" />
                </a>
              ))}
              {(topic.topperVideosAndBlogs || []).map((b, idx) => (
                <a key={`b-${idx}`} href={b.url} target="_blank" rel="noreferrer" className="timeline-slot" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div>
                    <span className="tag tag-sky" style={{ marginBottom: 4 }}>Topper Strategy / Resource</span>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{b.title}</div>
                    <div className="meta-line">{b.excerpt?.slice(0, 120)}</div>
                  </div>
                  <ExternalLink size={15} color="#4f46e5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {innerTab === 'ca' && (
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <h4 className="card-title"><FileText size={16} /> PIB Updates, Current Affairs & PT365 / Vision IAS Resources</h4>
              <a href="https://www.visionias.in/resources/all-current-affairs" target="_blank" rel="noreferrer" className="btn btn-sm">
                Open Vision IAS PT365 Portal <ExternalLink size={12} />
              </a>
            </div>
            {(topic.curatedLinks || []).length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                {topic.curatedLinks.map((lnk, idx) => (
                  <a key={idx} href={lnk.url} target="_blank" rel="noreferrer" className="btn btn-sm">
                    {lnk.label} <ExternalLink size={12} />
                  </a>
                ))}
              </div>
            )}
            {(topic.currentAffairsAndPib || []).length === 0 ? (
              <p>Refresh Daily Current Affairs tab to pull new matching PIB & Editorial briefings for this topic.</p>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {topic.currentAffairsAndPib.map((ca) => (
                  <div key={ca.id} style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span className="tag tag-primary">{ca.source}</span>
                      <span className="tag tag-sky">{ca.category}</span>
                      {ca.pubDate && <span className="tag">{ca.pubDate}</span>}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{ca.title}</div>
                    <p style={{ fontSize: 13, margin: '4px 0 6px' }}>{ca.summary}</p>
                    {ca.url && (
                      <a href={ca.url} target="_blank" rel="noreferrer" style={{ fontSize: 12.5 }}>
                        Read Original Briefing &rarr;
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TopicDiscussionHub({
  discussions,
  referenceBooks,
  initialTopicId,
  onDrillPyqs,
  onInspectSource,
}) {
  const topics = discussions?.topics || [];
  const [paperFilter, setPaperFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(initialTopicId || topics[0]?.id || '');

  const papers = ['All', 'Prelims GS', 'CSAT', 'GS 1', 'GS 2', 'GS 3', 'GS 4', 'Essay'];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return topics.filter((t) => {
      if (paperFilter !== 'All' && t.paper !== paperFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.bookChapters || []).some((c) => c.toLowerCase().includes(q)) ||
        (t.ncertExtracts || []).some((n) => n.title.toLowerCase().includes(q) || n.excerpt.toLowerCase().includes(q))
      );
    });
  }, [topics, paperFilter, search]);

  const activeTopic = useMemo(
    () =>
      filtered.find((t) => t.id === selectedId) ||
      topics.find((t) => t.id === initialTopicId) ||
      filtered[0] ||
      topics[0],
    [filtered, topics, selectedId, initialTopicId]
  );

  return (
    <div className="stack">
      <div className="hero-card">
        <div className="hero-eyebrow">
          360° Syllabus Knowledge Base · {discussions.totalNcertChapters} Extracted NCERT Chapters · {discussions.totalTelegramNotes} Topper Telegram Notes
        </div>
        <h2 className="hero-title">Topic Discussion Hub & Reference Repository</h2>
        <div className="hero-meta">
          Every syllabus micro-topic unified in one place: topic-sorted course lectures &amp; notes, downloaded NCERT textbook extracts, rank &le; 10 topper Telegram insights, offline topper copies, and live PIB / editorial / Indian Express Digital Plus briefings.
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          {papers.map((p) => (
            <button key={p} className={`tab-btn ${paperFilter === p ? 'active' : ''}`} onClick={() => setPaperFilter(p)}>
              {p}
            </button>
          ))}
        </div>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--muted)' }} />
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Search any UPSC topic, NCERT chapter, Constitutional concept, or lecture note..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ maxWidth: 420, flex: 1 }}
            value={activeTopic?.id || ''}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {filtered.map((t) => (
              <option key={t.id} value={t.id}>
                [{t.paper}] {t.subject} — {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <TopicKnowledgePanels
        topic={activeTopic}
        referenceBooks={referenceBooks}
        onDrillPyqs={onDrillPyqs}
        onInspectSource={onInspectSource}
      />
    </div>
  );
}
