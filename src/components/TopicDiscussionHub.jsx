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

export function TopicKnowledgePanels({ topic, onDrillPyqs }) {
  const [innerTab, setInnerTab] = useState('sarrthi');
  if (!topic) return null;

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
        <button className={`tab-btn ${innerTab === 'sarrthi' ? 'active' : ''}`} onClick={() => setInnerTab('sarrthi')}>
          <Video size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Course Lecture Notes ({topic.sarrthiTotal})
        </button>
        <button className={`tab-btn ${innerTab === 'ncert' ? 'active' : ''}`} onClick={() => setInnerTab('ncert')}>
          <BookOpen size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          NCERT Extracts ({topic.ncertExtracts?.length || 0})
        </button>
        <button className={`tab-btn ${innerTab === 'telegram' ? 'active' : ''}`} onClick={() => setInnerTab('telegram')}>
          <MessageSquareText size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Topper Telegram & Copies ({(topic.topperTelegramNotes?.length || 0) + (topic.topperCopies?.length || 0)})
        </button>
        <button className={`tab-btn ${innerTab === 'ca' ? 'active' : ''}`} onClick={() => setInnerTab('ca')}>
          <Newspaper size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          PIB / CA / PT365 ({topic.currentAffairsAndPib?.length || 0})
        </button>
      </div>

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
            {(topic.sarrthiUnits || []).length === 0 ? (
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
                          {it.url && (
                            <a href={it.url} target="_blank" rel="noreferrer" className="btn btn-sm">
                              Source <ExternalLink size={12} />
                            </a>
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
                    {(nc.offlineUrl || nc.sourceUrl) && (
                      <a href={docHref(nc.offlineUrl, nc.sourceUrl)} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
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
              <h4 className="card-title"><Award size={16} /> Offline Topper Evaluated Copies & Blogs</h4>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              {(topic.topperCopies || []).map((c, idx) => (
                <a key={idx} href={c.url} target="_blank" rel="noreferrer" className="timeline-slot" style={{ textDecoration: 'none', color: 'inherit' }}>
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
  initialTopicId,
  onDrillPyqs,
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

      <TopicKnowledgePanels topic={activeTopic} onDrillPyqs={onDrillPyqs} />
    </div>
  );
}
