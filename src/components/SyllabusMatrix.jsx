import React, { useState, useMemo } from 'react';
import {
  Check,
  CalendarPlus,
  Search,
  HelpCircle,
  BookOpen,
  Video,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { computeMicroTopicCoverage, docHref } from '../utils/scheduler';

export default function SyllabusMatrix({
  syllabus,
  referenceBooks,
  state,
  onToggleMicroTopic,
  onToggleOfficial,
  onTogglePillar,
  onOpenDiscussion,
  onInspectSource,
  onSchedule,
  onDrillPyqs,
  onOpenSarrthiSubject,
}) {
  const [paper, setPaper] = useState('All');
  const [query, setQuery] = useState('');
  const [showOfficial, setShowOfficial] = useState(false);
  const [showOptionals, setShowOptionals] = useState(false);
  const [expandedRefs, setExpandedRefs] = useState({});

  const refChaptersByMt = useMemo(() => {
    const map = new Map();
    for (const ch of referenceBooks?.chapters || []) {
      const mts = ch.microTopicIds?.length ? ch.microTopicIds : [ch.primaryMicroTopicId];
      for (const mt of mts) {
        if (!mt) continue;
        if (!map.has(mt)) map.set(mt, []);
        map.get(mt).push(ch);
      }
    }
    return map;
  }, [referenceBooks]);

  const papers = ['All', 'Prelims GS', 'CSAT', 'GS 1', 'GS 2', 'GS 3', 'GS 4', 'Essay'];

  const filteredMicro = useMemo(() => {
    const q = query.trim().toLowerCase();
    return syllabus.microTopics.filter((m) => {
      if (paper !== 'All' && m.paper !== paper) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.subPoints.some((s) => s.toLowerCase().includes(q)) ||
        m.primarySources.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [syllabus.microTopics, paper, query]);

  const filteredOptional = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return syllabus.optional;
    return syllabus.optional.filter(
      (o) => o.name.toLowerCase().includes(q) || o.text.toLowerCase().includes(q)
    );
  }, [syllabus.optional, query]);

  const coveredCount = state.masteredMicroTopics.length;
  const totalCount = syllabus.microTopics.length;

  const overallSixPillarPct = useMemo(() => {
    if (!syllabus.microTopics.length) return 0;
    const sum = syllabus.microTopics.reduce(
      (acc, m) => acc + computeMicroTopicCoverage(m, state).overall,
      0
    );
    return Math.round(sum / syllabus.microTopics.length);
  }, [syllabus.microTopics, state]);

  return (
    <div className="stack" style={{ gap: 18 }}>
      {/* Exam Structure Summary */}
      <div className="card" style={{ background: 'linear-gradient(120deg, #eef2ff 0%, #ffffff 70%)', borderColor: 'var(--primary-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ fontSize: 18 }}>UPSC CSE Complete Point-Wise Micro-Syllabus & Sources</h2>
            <p style={{ fontSize: 13 }}>
              Prelims: GS (200m) + CSAT (200m, 33% qualifying) · Mains: Essay (250m) + GS 1–4 (1000m) + Optional (500m) + Qualifying Languages (600m) · Interview: 275m.
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>
              {overallSixPillarPct}%
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              6-Pillar Coverage ({coveredCount}/{totalCount} topics complete)
            </div>
          </div>
        </div>
      </div>

      {/* Paper Tabs + Search */}
      <div className="tabs">
        {papers.map((p) => (
          <button key={p} className={`tab-btn ${paper === p ? 'active' : ''}`} onClick={() => setPaper(p)}>
            {p}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--muted)' }} />
          <input
            className="input"
            style={{ width: '100%', paddingLeft: 34 }}
            placeholder="Search micro-topics, sub-points, NCERTs, standard books..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="tag">{filteredMicro.length} micro-topics</span>
      </div>

      {/* Micro-Topic Cards */}
      <div className="stack">
        {filteredMicro.map((m) => {
          const done = state.masteredMicroTopics.includes(m.id);
          const cov = computeMicroTopicCoverage(m, state);
          return (
            <article key={m.id} className="card" style={{ borderLeft: done || cov.overall === 100 ? '4px solid var(--emerald)' : '4px solid var(--primary)' }}>
              <div className="card-header" style={{ marginBottom: 10 }}>
                <div>
                  <div className="meta-line" style={{ marginBottom: 4 }}>
                    <span className="tag tag-primary">{m.paper}</span>
                    <span className="tag">{m.subject}</span>
                    <span className="tag tag-amber">{m.weightageNote}</span>
                    <span className="tag tag-sky">{m.staticDynamicSplit}</span>
                    {m.linkedPyqCount > 0 && <span className="tag">{m.linkedPyqCount} PYQs</span>}
                    {m.linkedSarrthiCount > 0 && <span className="tag tag-emerald">{m.linkedSarrthiCount} Course Units</span>}
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 700 }}>{m.title}</h3>
                  {m.pairedWith && (
                    <div className="meta-line" style={{ marginTop: 4 }}>
                      <Layers size={13} color="#4f46e5" />
                      <span><strong>Topper Subject Pairing:</strong> {m.pairedWith}</span>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className={`tag ${cov.overall >= 80 ? 'tag-emerald' : cov.overall > 0 ? 'tag-amber' : ''}`}>
                    {cov.overall}% 6-Pillar Mastery
                  </span>
                  <button
                    className={`btn btn-sm ${done ? 'btn-emerald' : ''}`}
                    onClick={() => onToggleMicroTopic(m.id)}
                  >
                    <Check size={14} /> {done ? 'Covered' : 'Mark Covered'}
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={() => onSchedule(`${m.paper} · ${m.title}`, `micro:${m.id}`)}
                  >
                    <CalendarPlus size={14} /> Schedule
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={() => onDrillPyqs(m.paper, m.id)}
                  >
                    <HelpCircle size={14} /> Linked PYQs
                  </button>
                  {onOpenDiscussion && (
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => onOpenDiscussion(m.id)}
                    >
                      <BookOpen size={14} /> Topic Notes Hub
                    </button>
                  )}
                </div>
              </div>

              {/* Granular Sub-Points */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {m.subPoints.map((sp, i) => (
                  <span key={i} style={{ fontSize: 12.5, background: 'var(--surface-subtle)', padding: '4px 10px', borderRadius: 6, color: 'var(--ink-secondary)' }}>
                    • {sp}
                  </span>
                ))}
              </div>

              <div className="grid-2" style={{ gap: 12, fontSize: 13 }}>
                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 9, border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--ink)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <BookOpen size={14} color="#4f46e5" /> Best Coverage Materials
                  </div>
                  <div><strong>Primary:</strong> {m.primarySources.join(' · ')}</div>
                  <div style={{ marginTop: 4, color: 'var(--muted)' }}>
                    <strong>Value-Add:</strong> {m.supplementarySources.join(' · ')}
                  </div>
                </div>
                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 9, border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--ink)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Video size={14} color="#059669" /> Course Alignment &amp; Topper Directive
                  </div>
                  <div>
                    <strong>Modules:</strong>{' '}
                    {m.sarrthiSubjects.map((s, idx) => (
                      <button
                        key={idx}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '1px 6px', color: 'var(--primary)', textDecoration: 'underline' }}
                        onClick={() => onOpenSarrthiSubject(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <div style={{ marginTop: 4, color: 'var(--ink-secondary)' }}>{m.studyDirective}</div>
                </div>
              </div>

              {/* Exact Reference Book Chapters Checklist & Clickable Split PDFs/Insights */}
              {Array.isArray(m.bookChapters) && m.bookChapters.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)', marginBottom: 8 }}>
                    Reference Book Chapters to Complete ({cov.chDone}/{cov.chTotal})
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {m.bookChapters.map((ch, idx) => {
                      const chKey = `${m.id}:ch:${idx}`;
                      const chChecked = Boolean(state.pillarDone?.[chKey]);
                      return (
                        <button
                          key={chKey}
                          className={`chapter-pill ${chChecked ? 'done' : ''}`}
                          onClick={() => onTogglePillar(chKey)}
                        >
                          <Check size={13} />
                          <span>{ch}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(() => {
                const mtRefs = refChaptersByMt.get(m.id) || [];
                if (!mtRefs.length) return null;
                const isExp = Boolean(expandedRefs[m.id]);
                const shownRefs = isExp ? mtRefs : mtRefs.slice(0, 6);
                return (
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' }}>
                        Clickable Indexed Chapters &amp; Insights ({mtRefs.length} Split PDFs · {m.linkedSarrthiCount || 0} Sarrthi Notes/Lectures)
                      </div>
                      {mtRefs.length > 6 && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setExpandedRefs((prev) => ({ ...prev, [m.id]: !prev[m.id] }))}
                        >
                          {isExp ? 'Collapse Chapters' : `Show All ${mtRefs.length} Chapters`}
                        </button>
                      )}
                    </div>
                    <div className="source-chip-grid">
                      {shownRefs.map((ch) => (
                        <div key={ch.id} className="source-chip source-chip-ref">
                          <button
                            type="button"
                            className="source-chip-main"
                            onClick={() => onInspectSource?.(ch)}
                            title={ch.coreSummary || ch.title}
                          >
                            <BookOpen size={13} color="#059669" />
                            <span>
                              <strong>{ch.bookTitle.split('—')[0].trim()}</strong> · Ch.{ch.chNum}: {ch.title}
                            </span>
                          </button>
                          {docHref(ch.offlineUrl, ch.portalUrl) && (
                            <a
                              href={docHref(ch.offlineUrl, ch.portalUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="source-chip-pdf"
                              title={`Open PDF (${ch.pageCount} pp)`}
                            >
                              PDF
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* 6-Pillar Coverage Tracker */}
              <div style={{ marginTop: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span style={{ fontWeight: 700 }}>6-Pillar Completion (Click each pillar to update)</span>
                  <span style={{ color: 'var(--muted)' }}>{cov.overall}% covered</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${cov.overall}%` }} />
                </div>
                <div className="pillar-grid">
                  {cov.pillars.map((p) => {
                    const pKey = `${m.id}:${p.key}`;
                    return (
                      <button
                        key={p.key}
                        className={`pillar-btn ${p.done ? 'done' : ''}`}
                        onClick={() => onTogglePillar(pKey)}
                      >
                        <span style={{ fontWeight: 700 }}>{p.label}</span>
                        <span>{p.pct}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Topper Curated Links */}
              {Array.isArray(m.curatedLinks) && m.curatedLinks.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                  {m.curatedLinks.map((lnk, idx) => (
                    <a key={idx} href={lnk.url} target="_blank" rel="noreferrer" className="btn btn-sm">
                      <ExternalLink size={12} /> {lnk.label}
                    </a>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Official 86 Notification Clauses */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: showOfficial ? 12 : 0 }}>
          <div>
            <h3 className="card-title">Official UPSC Notification Clauses ({syllabus.official.length})</h3>
            <div className="meta-line">
              {state.masteredOfficial.length} / {syllabus.official.length} official clauses checked
            </div>
          </div>
          <button className="btn btn-sm" onClick={() => setShowOfficial(!showOfficial)}>
            {showOfficial ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {showOfficial ? 'Collapse' : 'Inspect All 86 Official Clauses'}
          </button>
        </div>
        {showOfficial && (
          <div style={{ maxHeight: 420, overflowY: 'auto' }}>
            {syllabus.official.map((item, idx) => {
              const checked = state.masteredOfficial.includes(idx);
              return (
                <div key={idx} className="row-item">
                  <div className="row-left">
                    <button className={`check-btn ${checked ? 'done' : ''}`} onClick={() => onToggleOfficial(idx)}>
                      {checked && <Check size={14} />}
                    </button>
                    <div>
                      <span className="tag" style={{ marginRight: 8 }}>{item.paper}</span>
                      <span style={{ fontSize: 13.5 }}>{item.topic}</span>
                    </div>
                  </div>
                  <button className="btn btn-sm" onClick={() => onSchedule(`${item.paper}: ${item.topic.slice(0, 90)}`, `topic:${idx}`)}>
                    Schedule
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 48 Optional Subject Outlines */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: showOptionals ? 12 : 0 }}>
          <div>
            <h3 className="card-title">Optional Subjects & Literature Syllabus Outlines ({filteredOptional.length})</h3>
            <div className="meta-line">Full Paper-I and Paper-II UPSC syllabus texts for all 48 optionals</div>
          </div>
          <button className="btn btn-sm" onClick={() => setShowOptionals(!showOptionals)}>
            {showOptionals ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {showOptionals ? 'Collapse' : 'Browse All 48 Optionals'}
          </button>
        </div>
        {showOptionals && (
          <div className="stack" style={{ gap: 10 }}>
            {filteredOptional.map((o) => (
              <details key={o.name} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>{o.name}</summary>
                <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12.5, lineHeight: 1.5, maxHeight: 360, overflowY: 'auto', marginTop: 10, color: 'var(--ink-secondary)' }}>
                  {o.text}
                </pre>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
