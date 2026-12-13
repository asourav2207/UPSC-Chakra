import React, { useState, useMemo } from 'react';
import {
  Search,
  Download,
  CalendarPlus,
  ExternalLink,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  PenTool,
  Sparkles,
} from 'lucide-react';
import { exportQuestionsCsv } from '../utils/scheduler';

export default function QuestionBank({
  questions,
  vivekMcqs,
  papers,
  syllabus,
  topicDiscussions,
  state,
  initialPaper,
  initialMicroTopic,
  onOpenAttempt,
  onSelectMcqOption,
  onWriteMainsAnswer,
  onOpenDiscussion,
  onInspectSource,
  onSchedule,
}) {
  const [bankMode, setBankMode] = useState('pyqs'); // 'pyqs' | 'vivek' | 'all'
  const [paperFilter, setPaperFilter] = useState(initialPaper || 'All');
  const [yearFilter, setYearFilter] = useState('All');
  const [mtFilter, setMtFilter] = useState(initialMicroTopic || 'All');
  const [diffFilter, setDiffFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(35);
  const [showCoverage, setShowCoverage] = useState(false);
  const [hintOpenId, setHintOpenId] = useState(null);

  const topicMap = useMemo(() => {
    const map = {};
    for (const t of topicDiscussions?.topics || []) {
      map[t.id] = t;
    }
    return map;
  }, [topicDiscussions]);

  const paperOpts = ['All', 'Prelims GS', 'CSAT', 'GS 1', 'GS 2', 'GS 3', 'GS 4', 'Essay', 'Mains GS-I (1997-2012)', 'Mains GS-II (1997-2012)'];
  const years = Array.from({ length: 30 }, (_, i) => 2026 - i);
  const diffOpts = ['All', 'Easy', 'Moderate', 'Hard', 'Very Hard'];
  const combinedPool = useMemo(() => {
    const vsRaw = (vivekMcqs?.items || []).map((v) => ({
      id: v.id,
      year: 2026,
      number: v.number,
      paper: v.paper || 'Prelims GS',
      subject: v.subject || 'Indian Economy',
      marks: 2,
      difficulty: 'Moderate',
      questionType: 'Vivek Singh 450 MCQ',
      microTopicId: v.microTopicId || 'PRE-ECO-01',
      microTopicTitle: `${v.book} · ${v.chapter}`,
      subSyllabusPoint: v.chapter,
      question: v.question,
      options: v.options || [],
      answer: v.answer || '',
      explanation: v.explanation || '',
    }));
    if (bankMode === 'vivek') return vsRaw;
    if (bankMode === 'all') return [...questions, ...vsRaw];
    return questions;
  }, [questions, vivekMcqs, bankMode]);

  const typeOpts = useMemo(() => ['All', ...Array.from(new Set(combinedPool.map((q) => q.questionType))).sort()], [combinedPool]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combinedPool
      .filter((item) => {
        if (paperFilter !== 'All' && item.paper !== paperFilter) return false;
        if (yearFilter !== 'All' && String(item.year) !== String(yearFilter)) return false;
        if (mtFilter !== 'All' && item.microTopicId !== mtFilter) return false;
        if (diffFilter !== 'All' && item.difficulty !== diffFilter) return false;
        if (typeFilter !== 'All' && item.questionType !== typeFilter) return false;
        if (!q) return true;
        return (
          item.question.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q) ||
          (item.microTopicTitle || '').toLowerCase().includes(q) ||
          (item.subSyllabusPoint || '').toLowerCase().includes(q) ||
          (item.explanation || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.year - a.year || Number(a.number || 999) - Number(b.number || 999));
  }, [combinedPool, paperFilter, yearFilter, mtFilter, diffFilter, typeFilter, query]);

  const coverageRows = useMemo(() => {
    const rows = [];
    for (let y = 2026; y >= 1997; y--) {
      const yq = questions.filter((q) => q.year === y);
      const yp = papers.filter((p) => p.year === y);
      rows.push({
        year: y,
        pdfs: yp.length,
        prelims: yq.filter((q) => q.paper === 'Prelims GS').length,
        csat: yq.filter((q) => q.paper === 'CSAT').length,
        mains: yq.filter((q) => ['GS 1', 'GS 2', 'GS 3', 'GS 4', 'Mains GS-I (1997-2012)', 'Mains GS-II (1997-2012)'].includes(q.paper)).length,
        essay: yq.filter((q) => q.paper === 'Essay').length,
      });
    }
    return rows;
  }, [questions, papers]);

  return (
    <div className="stack" style={{ gap: 18 }}>
      {/* Top Toolbar */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: 18 }}>
              30-Year UPSC PYQ Compendium ({questions.length.toLocaleString()} Classified Questions · 1997–2026)
            </h2>
            <div className="meta-line">
              100% tagged with Year, Paper, Subject, Micro-Syllabus Point, Marks, Question Archetype, Difficulty & Static/Dynamic split
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-sm" onClick={() => setShowCoverage(!showCoverage)}>
              {showCoverage ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              30-Year Coverage Matrix
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => exportQuestionsCsv(filtered)}>
              <Download size={14} /> Export CSV ({filtered.length.toLocaleString()})
            </button>
          </div>
        </div>

        {/* Source Mode Switch + Filter Controls */}
        <div className="tabs" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`tab-btn ${bankMode === 'pyqs' ? 'active' : ''}`}
            onClick={() => { setBankMode('pyqs'); setLimit(35); }}
          >
            UPSC 30-Yr PYQs ({questions.length.toLocaleString()})
          </button>
          <button
            type="button"
            className={`tab-btn ${bankMode === 'vivek' ? 'active' : ''}`}
            onClick={() => { setBankMode('vivek'); setLimit(35); }}
          >
            Vivek Singh 450 Economy MCQs ({vivekMcqs?.items?.length || 0})
          </button>
          <button
            type="button"
            className={`tab-btn ${bankMode === 'all' ? 'active' : ''}`}
            onClick={() => { setBankMode('all'); setLimit(35); }}
          >
            Combined Practice ({(questions.length + (vivekMcqs?.items?.length || 0)).toLocaleString()})
          </button>
        </div>

        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--muted)' }} />
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Search question text, topic, sub-syllabus point..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(35);
              }}
            />
          </div>
          <select className="select" value={paperFilter} onChange={(e) => { setPaperFilter(e.target.value); setLimit(35); }}>
            {paperOpts.map((p) => <option key={p} value={p}>{p === 'All' ? 'All Papers' : p}</option>)}
          </select>
          <select className="select" value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setLimit(35); }}>
            <option value="All">All 30 Years</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select className="select" value={mtFilter} onChange={(e) => { setMtFilter(e.target.value); setLimit(35); }} style={{ maxWidth: 220 }}>
            <option value="All">All Micro-Topics</option>
            {syllabus.microTopics.map((m) => (
              <option key={m.id} value={m.id}>{m.paper} · {m.title.slice(0, 48)}</option>
            ))}
          </select>
          <select className="select" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setLimit(35); }}>
            {typeOpts.map((t) => <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>)}
          </select>
          <select className="select" value={diffFilter} onChange={(e) => { setDiffFilter(e.target.value); setLimit(35); }}>
            {diffOpts.map((d) => <option key={d} value={d}>{d === 'All' ? 'All Difficulty' : d}</option>)}
          </select>
        </div>
      </div>

      {/* Collapsible 30-Year Coverage Matrix */}
      {showCoverage && (
        <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Year</th>
                <th>Official Papers</th>
                <th>Prelims GS</th>
                <th>CSAT (2011+)</th>
                <th>Mains GS</th>
                <th>Essay Prompts</th>
              </tr>
            </thead>
            <tbody>
              {coverageRows.map((r) => (
                <tr key={r.year}>
                  <td><strong>{r.year}</strong></td>
                  <td>{r.pdfs}</td>
                  <td>{r.prelims}</td>
                  <td>{r.csat || '—'}</td>
                  <td>{r.mains || '—'}</td>
                  <td>{r.essay}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="meta-line">
        Showing {Math.min(limit, filtered.length)} of {filtered.length.toLocaleString()} matching PYQs
      </div>

      {/* Questions List */}
      <div className="stack">
        {filtered.slice(0, limit).map((q) => {
          const rating = state.attempts?.[q.id];
          const selectedOpt = state.mcqSelections?.[q.id];
          const isMcq = Array.isArray(q.options) && q.options.length > 0;
          const isMains = !['Prelims GS', 'CSAT'].includes(q.paper);
          return (
            <article key={q.id} className={isMcq ? 'mcq-card' : 'card'} style={!isMcq ? { padding: '22px 26px' } : undefined}>
              <div className="meta-line" style={{ marginBottom: 10 }}>
                <span className="tag tag-primary">{q.year}</span>
                <span className="tag">{q.paper}{q.number ? ` · Q${q.number}` : ''}</span>
                <span className="tag tag-sky">{q.subject}</span>
                <span className="tag tag-amber">{q.marks} Marks</span>
                <span className="tag">{q.questionType}</span>
                <span className={`tag ${q.difficulty === 'Very Hard' || q.difficulty === 'Hard' ? 'tag-rose' : 'tag-emerald'}`}>
                  {q.difficulty}
                </span>
                <span className="tag">{q.staticVsDynamic}</span>
                {selectedOpt && (
                  <span className="tag tag-primary">Selected ({selectedOpt.toUpperCase()})</span>
                )}
                {rating && (
                  <span className={`tag ${rating === 'Revisit' ? 'tag-rose' : 'tag-emerald'}`}>
                    <CheckCircle2 size={12} /> {rating}
                  </span>
                )}
              </div>

              {q.context && (
                <details style={{ marginBottom: 12, background: 'var(--surface-subtle)', padding: '10px 14px', borderRadius: 10 }}>
                  <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Read Passage / Context</summary>
                  <p style={{ fontSize: 13.5, marginTop: 8, lineHeight: 1.6 }}>{q.context}</p>
                </details>
              )}

              {isMcq ? (
                <div>
                  <div className="mcq-stem">{q.stem || q.question}</div>

                  {Array.isArray(q.statements) && q.statements.length > 0 && (
                    <div className="mcq-statements">
                      {q.statements.map((st, idx) => (
                        <div key={idx} className="mcq-statement">{st}</div>
                      ))}
                    </div>
                  )}

                  {q.questionPrompt && <div className="mcq-prompt-tail">{q.questionPrompt}</div>}

                  <div className="mcq-option-grid">
                    {q.options.map((opt) => {
                      const isSel = selectedOpt === opt.key;
                      const isRight = selectedOpt && q.answer && q.answer.toLowerCase() === opt.key.toLowerCase();
                      const isWrongSel = isSel && q.answer && q.answer.toLowerCase() !== opt.key.toLowerCase();
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          className={`mcq-option ${isSel ? 'selected' : ''} ${isRight ? 'correct' : ''} ${isWrongSel ? 'wrong' : ''}`}
                          onClick={() => onSelectMcqOption?.(q.id, opt.key)}
                        >
                          <span className="mcq-option-badge">{opt.label}</span>
                          <span>{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                  {(selectedOpt && (q.answer || q.explanation)) && (
                    <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                      {q.answer && (
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: selectedOpt.toLowerCase() === q.answer.toLowerCase() ? '#059669' : '#dc2626', marginBottom: 4 }}>
                          {selectedOpt.toLowerCase() === q.answer.toLowerCase() ? `Correct (${q.answer.toUpperCase()})` : `Selected ${selectedOpt.toUpperCase()} · Correct Answer: ${q.answer.toUpperCase()}`}
                        </div>
                      )}
                      {q.explanation && (
                        <div style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.7, color: 'var(--ink)', whiteSpace: 'pre-line' }}>
                  {q.question}
                </div>
              )}

              <div className="meta-line" style={{ marginTop: 14 }}>
                <span><strong>Syllabus Point:</strong> {q.microTopicTitle} → <em>{q.subSyllabusPoint}</em></span>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                <button className="btn btn-sm btn-primary" onClick={() => onOpenAttempt(q)}>
                  {rating ? `Attempt: ${rating}` : 'Log Attempt & Recall'}
                </button>
                {isMains && (
                  <button className="btn btn-sm btn-emerald" onClick={() => onWriteMainsAnswer?.(q)}>
                    <PenTool size={13} /> Write on QCA Sheet
                  </button>
                )}
                <button
                  className="btn btn-sm"
                  onClick={() => onSchedule(`${q.year} ${q.paper} · ${q.question.slice(0, 120)}`, `question:${q.id}`)}
                >
                  <CalendarPlus size={13} /> Schedule Drill
                </button>
                {topicMap[q.microTopicId] && (
                  <button
                    className="btn btn-sm"
                    onClick={() => setHintOpenId(hintOpenId === q.id ? null : q.id)}
                  >
                    {hintOpenId === q.id ? 'Hide Study Hint' : 'Answer Hint & NCERT/Notes'}
                  </button>
                )}
                {q.official && (
                  <a className="btn btn-sm" href={q.official} target="_blank" rel="noopener noreferrer">
                    Official UPSC PDF <ExternalLink size={12} />
                  </a>
                )}
                {q.source && q.source !== q.official && (
                  <a className="btn btn-sm" href={q.source} target="_blank" rel="noopener noreferrer">
                    Source <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {hintOpenId === q.id && topicMap[q.microTopicId] && (
                <div style={{ marginTop: 14, padding: '14px 16px', borderRadius: 12, background: 'var(--primary-soft)', border: '1px solid var(--primary-border)', fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <strong style={{ color: 'var(--primary)' }}>Topic Dossier Hint: {topicMap[q.microTopicId].title}</strong>
                    {onOpenDiscussion && (
                      <button className="btn btn-sm btn-primary" onClick={() => onOpenDiscussion(q.microTopicId)}>
                        Open Full Discussion Hub
                      </button>
                    )}
                  </div>
                  <p style={{ margin: '4px 0 8px' }}>{topicMap[q.microTopicId].synthesizedBrief}</p>
                  {topicMap[q.microTopicId].ncertExtracts?.[0] && (
                    <div style={{ background: '#fff', padding: '8px 12px', borderRadius: 8, marginBottom: 6 }}>
                      <strong>NCERT ({topicMap[q.microTopicId].ncertExtracts[0].bookTitle} Ch {topicMap[q.microTopicId].ncertExtracts[0].chapterNum}):</strong>{' '}
                      {topicMap[q.microTopicId].ncertExtracts[0].excerpt?.slice(0, 240)}...
                    </div>
                  )}
                  {topicMap[q.microTopicId].topperTelegramNotes?.[0] && (
                    <div style={{ background: '#fff', padding: '8px 12px', borderRadius: 8 }}>
                      <strong>Topper Insight ({topicMap[q.microTopicId].topperTelegramNotes[0].channel}):</strong>{' '}
                      {topicMap[q.microTopicId].topperTelegramNotes[0].text?.slice(0, 220)}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {filtered.length > limit && (
        <button className="btn" style={{ alignSelf: 'center' }} onClick={() => setLimit((l) => l + 50)}>
          Load 50 More Questions ({filtered.length - limit} remaining)
        </button>
      )}
    </div>
  );
}
