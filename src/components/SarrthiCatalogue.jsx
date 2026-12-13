import React, { useState, useMemo } from 'react';
import {
  Search,
  Check,
  CalendarPlus,
  ExternalLink,
  Video,
  FileText,
  ChevronDown,
  ChevronUp,
  Layers,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { docHref } from '../utils/scheduler';

export default function SarrthiCatalogue({
  sarrthi,
  referenceBooks,
  state,
  initialSubject,
  onToggleSarrthiItem,
  onInspectSource,
  onSchedule,
  onDrillPyqs,
}) {
  const [batchFilter, setBatchFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState(initialSubject || 'All');
  const [complexityFilter, setComplexityFilter] = useState('All');
  const [viewMode, setViewMode] = useState('sequence'); // 'sequence' | 'catalogue'
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(40);
  const [showStorefront, setShowStorefront] = useState(false);

  const batches = ['All', ...sarrthi.batches.map((b) => b.name.includes('Batch 7') ? 'Batch 7 (GS Foundation 2027)' : b.name.includes('E7') ? 'E7 Mentorship Group (Batch 7)' : b.name.includes('Beginners') ? "Beginners' Kit 2027/28" : b.name.includes('Shortlist') ? 'Current Affairs (The Shortlist PRO)' : 'Library (Free Resources)')];
  const subjects = useMemo(() => {
    const set = new Set(sarrthi.items.map((i) => i.subject));
    return ['All', ...Array.from(set).sort()];
  }, [sarrthi.items]);
  const complexities = ['All', 'Orientation & Strategy', 'Foundation Core', 'Current Integration', 'Mains Application', 'Answer Writing & Testing'];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = sarrthi.items.filter((it) => {
      if (batchFilter !== 'All' && it.batch !== batchFilter) return false;
      if (subjectFilter !== 'All' && it.subject !== subjectFilter && !it.canonicalSubject.toLowerCase().includes(subjectFilter.toLowerCase())) return false;
      if (complexityFilter !== 'All' && it.complexity !== complexityFilter) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.subject.toLowerCase().includes(q) ||
        it.unit.toLowerCase().includes(q) ||
        it.microTopicTitle.toLowerCase().includes(q) ||
        (it.subTopicsCovered || it.coreSummary || '').toLowerCase().includes(q)
      );
    });
    if (viewMode === 'sequence') {
      return [...list].sort((a, b) => a.sequenceOrder - b.sequenceOrder || a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => a.batch.localeCompare(b.batch) || a.subject.localeCompare(b.subject));
  }, [sarrthi.items, batchFilter, subjectFilter, complexityFilter, query, viewMode]);

  const itemKey = (it) => `${it.batch}|${it.subject}|${it.unit}|${it.name}`;
  const doneCount = state.completedSarrthi.length;

  return (
    <div className="stack" style={{ gap: 18 }}>
      {/* Enrolled Batches Strip */}
      <div className="grid-3">
        {sarrthi.batches.slice(0, 3).map((b) => (
          <div key={b.id} className="stat-tile">
            <div className="stat-label">
              <span>{b.type}</span>
              <span className="tag tag-emerald">Active</span>
            </div>
            <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--ink)' }}>{b.name}</div>
            <div className="stat-sub">{b.subjectsCount} subjects · {b.testsCount} tests</div>
          </div>
        ))}
      </div>

      {/* Controls & Sequence Toggle */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: 17 }}>
              Course 360° Aligned Catalogue ({sarrthi.items.length.toLocaleString()} Resources)
            </h2>
            <div className="meta-line">
              {doneCount} completed · Every lecture, note, handout, PYQ, test & CA class aligned to UPSC micro-topics, pre-reads & topper sequence
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className={`btn btn-sm ${viewMode === 'sequence' ? 'btn-primary' : ''}`}
              onClick={() => setViewMode('sequence')}
            >
              <Layers size={14} /> Topper Sequence Order
            </button>
            <button
              className={`btn btn-sm ${viewMode === 'catalogue' ? 'btn-primary' : ''}`}
              onClick={() => setViewMode('catalogue')}
            >
              Group by Batch & Subject
            </button>
          </div>
        </div>

        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--muted)' }} />
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Search lectures, notes, chapters, NCERT pre-reads, micro-topics..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(40);
              }}
            />
          </div>
          <select className="select" value={batchFilter} onChange={(e) => { setBatchFilter(e.target.value); setLimit(40); }}>
            {batches.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
          <select className="select" value={subjectFilter} onChange={(e) => { setSubjectFilter(e.target.value); setLimit(40); }}>
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className="select" value={complexityFilter} onChange={(e) => { setComplexityFilter(e.target.value); setLimit(40); }}>
            {complexities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="meta-line">
        Showing {Math.min(limit, filtered.length)} of {filtered.length.toLocaleString()} aligned Sarrthi resources
      </div>

      {/* Resource Cards */}
      <div className="stack">
        {filtered.slice(0, limit).map((it, idx) => {
          const k = itemKey(it);
          const done = state.completedSarrthi.includes(k);
          return (
            <article key={k + idx} className="card" style={{ padding: '16px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div className="meta-line" style={{ marginBottom: 5 }}>
                    <span className="tag tag-primary">Seq #{it.sequenceOrder}</span>
                    <span className="tag">{it.batch}</span>
                    <span className="tag tag-sky">{it.subject} · {it.unit}</span>
                    <span className="tag tag-amber">{it.complexity}</span>
                    {it.duration && <span className="tag">{it.duration}</span>}
                    {it.status && it.status !== 'Pending' && it.status !== 'Available' && (
                      <span className="tag tag-emerald">Portal: {it.status}</span>
                    )}
                  </div>
                  <h3 style={{ fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
                    {it.kind.includes('Lecture') ? <Video size={15} color="#4f46e5" /> : <FileText size={15} color="#059669" />}
                    {it.name}
                  </h3>
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 6 }}>
                    <strong>Syllabus Alignment:</strong> {it.paper} → {it.microTopicTitle}
                  </div>
                  {(it.subTopicsCovered || it.coreSummary) && (
                    <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4, lineHeight: 1.55 }}>
                      <strong>{it.coreSummary ? 'Knowledge Summary:' : 'Sub-Topics Covered:'}</strong> {it.coreSummary || it.subTopicsCovered}
                    </div>
                  )}
                  {(it.preRead || it.postAction) && (
                    <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                      {it.preRead && <><strong>Pre-Read:</strong> {it.preRead} · </>}
                      {it.postAction && <><strong>Post-Read:</strong> {it.postAction}</>}
                    </div>
                  )}
                  {it.annotationSummary && (
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', background: 'var(--bg)', padding: '6px 10px', borderRadius: 8, marginTop: 6 }}>
                      <strong>Class Handout Annotation Scope:</strong> {it.annotationSummary}
                    </div>
                  )}

                  {Array.isArray(it.classNotes) && it.classNotes.length > 0 && (
                    <div className="source-chip-grid" style={{ marginTop: 10 }}>
                      {it.classNotes.map((cn, ci) => (
                        <div key={cn.id || ci} className="source-chip">
                          <button type="button" className="source-chip-main" onClick={() => onInspectSource?.(cn)}>
                            <FileText size={12} color="#4f46e5" />
                            <span>{cn.title}</span>
                          </button>
                          {docHref(cn.offlineUrl, cn.portalUrl) && (
                            <a href={docHref(cn.offlineUrl, cn.portalUrl)} target="_blank" rel="noreferrer" className="source-chip-pdf">PDF</a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {Array.isArray(it.matchingTests) && it.matchingTests.length > 0 && (
                    <div className="source-chip-grid" style={{ marginTop: 8 }}>
                      {it.matchingTests.map((mt, mti) => (
                        <div key={mt.id || mti} className="source-chip source-chip-test">
                          <button type="button" className="source-chip-main" onClick={() => onInspectSource?.(mt)}>
                            <span>{mt.title}</span>
                          </button>
                          {docHref(mt.offlineUrl, mt.portalUrl) && (
                            <a href={docHref(mt.offlineUrl, mt.portalUrl)} target="_blank" rel="noreferrer" className="source-chip-pdf">PDF</a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {Array.isArray(it.matchingRefChapterIds) && it.matchingRefChapterIds.length > 0 && referenceBooks?.chapters && (
                    <div className="source-chip-grid" style={{ marginTop: 8 }}>
                      {it.matchingRefChapterIds.slice(0, 4).map((cid) => {
                        const ch = referenceBooks.chapters.find((c) => c.id === cid);
                        if (!ch) return null;
                        return (
                          <div key={cid} className="source-chip source-chip-ref">
                            <button type="button" className="source-chip-main" onClick={() => onInspectSource?.(ch)}>
                              <BookOpen size={12} color="#059669" />
                              <span>{ch.bookTitle.split('—')[0].trim()} Ch.{ch.chNum}: {ch.title}</span>
                            </button>
                            {docHref(ch.offlineUrl, ch.portalUrl) && (
                              <a href={docHref(ch.offlineUrl, ch.portalUrl)} target="_blank" rel="noreferrer" className="source-chip-pdf">PDF</a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {Array.isArray(it.topperValueAdditions) && it.topperValueAdditions.length > 0 && (
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {it.topperValueAdditions.slice(0, 2).map((tv, tvi) => (
                        <div key={tv.id || tvi} style={{ fontSize: 12, padding: '6px 8px', borderRadius: 6, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                          <strong style={{ color: '#6d28d9' }}>{tv.topper}:</strong> {tv.pointer}{' '}
                          {docHref(tv.offlineUrl, tv.remoteUrl) && (
                            <a href={docHref(tv.offlineUrl, tv.remoteUrl)} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>[PDF]</a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button className={`btn btn-sm ${done ? 'btn-emerald' : ''}`} onClick={() => onToggleSarrthiItem(k)}>
                    <Check size={14} /> {done ? 'Completed' : 'Mark Done'}
                  </button>
                  {(it.offlinePdf || it.coreSummary) && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onInspectSource?.({ ...it, title: it.name, offlineUrl: it.offlinePdf })}
                    >
                      <Sparkles size={13} /> Insights
                    </button>
                  )}
                  <button
                    className="btn btn-sm"
                    onClick={() => onSchedule(`${it.subject}: ${it.name}`, `sarrthi:${idx}`)}
                  >
                    <CalendarPlus size={14} /> Schedule
                  </button>
                  <button className="btn btn-sm" onClick={() => onDrillPyqs(it.paper, it.microTopicId)}>
                    PYQs
                  </button>
                  {docHref(it.offlinePdf, it.url) && (
                    <a className="btn btn-sm" href={docHref(it.offlinePdf, it.url)} target="_blank" rel="noopener noreferrer">
                      {docHref(it.offlinePdf, it.url).startsWith('/offline-library/') ? 'Offline PDF' : 'Open PDF'} <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length > limit && (
        <button className="btn" style={{ alignSelf: 'center' }} onClick={() => setLimit((l) => l + 50)}>
          Show 50 More Resources ({filtered.length - limit} remaining)
        </button>
      )}

      {/* Upcoming Batch 7 Subjects + Storefront */}
      <section className="card">
        <div className="card-header">
          <h3 className="card-title">Upcoming / Scheduled Batch 7 Subjects ({sarrthi.upcomingSubjects.length})</h3>
        </div>
        <div className="grid-3">
          {sarrthi.upcomingSubjects.map((u, i) => (
            <div key={i} style={{ padding: 12, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--surface-subtle)' }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{u.subject}</div>
              <div className="tag tag-amber" style={{ margin: '5px 0' }}>{u.paper}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{u.status} — {u.note}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-header" style={{ marginBottom: showStorefront ? 12 : 0 }}>
          <h3 className="card-title">External Course &amp; Public Portal Directory ({sarrthi.publicCatalogue.length} Courses)</h3>
          <button className="btn btn-sm" onClick={() => setShowStorefront(!showStorefront)}>
            {showStorefront ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {showStorefront ? 'Hide' : 'Browse Storefront'}
          </button>
        </div>
        {showStorefront && (
          <div className="grid-2">
            {sarrthi.publicCatalogue.map((c, i) => (
              <div key={i} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
                <div className="tag">{c.group}</div>
                <div style={{ fontWeight: 700, marginTop: 6 }}>{c.name}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', margin: '4px 0' }}>Start: {c.start}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <a className="btn btn-sm" href={c.url} target="_blank" rel="noopener noreferrer">Course Page</a>
                  {c.brochure && <a className="btn btn-sm" href={c.brochure} target="_blank" rel="noopener noreferrer">Brochure</a>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
