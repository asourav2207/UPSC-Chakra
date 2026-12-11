import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Award,
  Timer,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  BookOpen,
  Play,
  Pause,
  RotateCcw,
  Save,
} from 'lucide-react';

const DIRECTIVE_GUIDE = [
  { key: 'critically', label: 'Critically Evaluate / Examine', rule: 'Must present BOTH strengths/achievements AND constraints/shortcomings, ending with balanced judgement.' },
  { key: 'discuss', label: 'Discuss / Elucidate', rule: 'Sweep across multiple dimensions (social, economic, political, legal, ethical) with concrete examples per heading.' },
  { key: 'analyze', label: 'Analyze / Examine', rule: 'Deconstruct causes, mechanisms, and impacts using causal flowcharts and specific Constitutional/Data evidence.' },
  { key: 'comment', label: 'Comment / To what extent', rule: 'Take a nuanced stand right in line 2, substantiate it across 2 axes, and address exceptions or edge cases.' },
];

function evaluateMainsAnswer({ promptText, subjectId, answerText, targetWords }) {
  const clean = answerText.trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const paragraphs = clean ? clean.split(/\n\s*\n/).filter(Boolean) : [];
  const lines = clean ? clean.split(/\n/).filter((l) => l.trim()) : [];

  const lower = clean.toLowerCase();
  const promptLower = (promptText || '').toLowerCase();

  // Check structure signals
  const hasHeadingsOrBullets = lines.some((l) => /^(\d+[.)]|[-•*]|\b[I|V|X]+\.|#{1,3}\s|[A-Z][A-Za-z\s]{3,35}:)/.test(l.trim()));
  const hasVisualMarker = /\[?(diagram|flowchart|map|timeline|matrix|->|=>|table)\]?/i.test(clean) || lines.some((l) => l.includes('->'));
  const hasDataOrCitations = /(\bart(icle)?\.?\s*\d+|\bsec(tion)?\.?\s*\d+|\d+%|\b(sc|supreme court|case|kesavananda|maneka|minerva|sabarimala|niti|rbi|plfs|nfhs|arc|committee|act|20\d{2}|19\d{2})\b)/i.test(clean);
  const hasCounterOrNuance = /\b(however|nevertheless|challenge|limitation|concern|conversely|criticism|yet|balance|on the other hand|despite|trade-off)\b/i.test(clean);
  const hasConclusion = /\b(way forward|conclusion|thus|therefore|hence|constitutional|talisman|sustainable|viksit|governance)\b/i.test(lines.slice(-3).join(' '));
  const hasThinkerOrTerm = /\b(gandhi|kant|aristotle|mill|bentham|locke|nolan|kautilya|ambedkar|nehru|palkhivala|de beauvoir|rawls|anekantavada|talisman)\b/i.test(clean);

  // Word budget discipline
  const minW = Math.round(targetWords * 0.72);
  const maxW = Math.round(targetWords * 1.18);
  const wordDisciplineOk = words >= minW && words <= maxW;

  // Compute 5 Topper Rubric Scores (out of 10)
  const first80 = clean.split(/\s+/).slice(0, 45).join(' ').toLowerCase();
  const promptKeywords = promptLower
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 4)
    .slice(0, 6);
  const matchedPromptKeywords = promptKeywords.filter((kw) => first80.includes(kw)).length;

  let introScore = 0.5;
  if (words > 25 && matchedPromptKeywords >= 1) introScore += 0.75;
  if (hasDataOrCitations || hasThinkerOrTerm) introScore += 0.75;
  introScore = Math.min(2, Number(introScore.toFixed(1)));

  let structScore = 0.5;
  if (hasHeadingsOrBullets) structScore += 0.75;
  if (hasVisualMarker || subjectId === 'Essay') structScore += 0.75;
  structScore = Math.min(2, Number(structScore.toFixed(1)));

  let subScore = 0.5;
  if (hasDataOrCitations) subScore += 1.25;
  if (hasThinkerOrTerm || /\beg\.|example|for instance|case|report/i.test(clean)) subScore += 1.25;
  subScore = Math.min(3, Number(subScore.toFixed(1)));

  let depthScore = 0.5;
  if (words >= minW) depthScore += 0.75;
  if (hasCounterOrNuance) depthScore += 0.75;
  depthScore = Math.min(2, Number(depthScore.toFixed(1)));

  let concScore = 0;
  if (lines.length >= 4 && hasConclusion) concScore = 1;
  else if (words >= minW * 0.7) concScore = 0.5;

  const totalOutOf10 = Number((introScore + structScore + subScore + depthScore + concScore).toFixed(1));

  const feedback = [];
  if (words < minW) {
    feedback.push({ type: 'warn', text: `Under target word density (${words}/${targetWords} words). Expand concrete examples or add a counter-perspective section.` });
  } else if (words > maxW) {
    feedback.push({ type: 'warn', text: `Over word limit (${words}/${targetWords} words). Toppers trim prose into crisp micro-bullets to finish all 20 GS questions in time.` });
  } else if (wordDisciplineOk) {
    feedback.push({ type: 'good', text: `Tight UPSC QCA word discipline (${words}/${targetWords} words).` });
  }

  if (!hasHeadingsOrBullets && subjectId !== 'Essay') {
    feedback.push({ type: 'warn', text: 'Missing boxed sub-headings or numbered bullets. Ishita Kishore & Aditya Srivastava mirror the question nouns as explicit sub-headers.' });
  } else if (hasHeadingsOrBullets && subjectId !== 'Essay') {
    feedback.push({ type: 'good', text: 'Structured with clear headings/bullet points for fast examiner scanning.' });
  }

  if (!hasDataOrCitations && subjectId !== 'Essay') {
    feedback.push({ type: 'warn', text: `Add specific ${subjectId === 'GS 2' ? 'Articles & SC cases' : subjectId === 'GS 3' ? 'PLFS/RBI/Budget figures or Acts' : subjectId.includes('GS 4') ? 'Thinkers & ethical examples' : 'Sites, dates, or Census stats'}.` });
  } else if (hasDataOrCitations) {
    feedback.push({ type: 'good', text: 'Strong evidence density (Constitutional Articles, cases, committees, statutes, or data cited).' });
  }

  if (!hasVisualMarker && subjectId !== 'Essay') {
    feedback.push({ type: 'warn', text: 'No diagram/timeline/flowchart detected. Mark a [Map / Flowchart ->] block to match AIR 1-10 scripts.' });
  }

  if (!hasCounterOrNuance) {
    feedback.push({ type: 'warn', text: 'Add a balanced "Challenges / Limitations / Antithesis" block — crucial for Evaluative & UPSC Essay answers.' });
  } else {
    feedback.push({ type: 'good', text: 'Includes multi-dimensional counter-perspective / challenge analysis.' });
  }

  if (!hasConclusion) {
    feedback.push({ type: 'warn', text: 'Add a crisp 2-line Constitutional / Viksit Bharat / Gandhi Talisman Way Forward.' });
  }

  const maxParagraphWords = Math.max(0, ...paragraphs.map((p) => p.split(/\s+/).length));
  if (maxParagraphWords > 95 && subjectId !== 'Essay') {
    feedback.push({ type: 'warn', text: `One paragraph has ${maxParagraphWords} words. Break GS paragraphs above ~55 words into bullet points.` });
  }

  return {
    words,
    totalOutOf10,
    breakdown: { introScore, structScore, subScore, depthScore, concScore },
    feedback,
  };
}

export default function AnswerStudio({
  analysis,
  questions,
  state,
  initialPrompt,
  onSaveDraft,
}) {
  const subjects = analysis?.subjects || [];
  const [subTab, setSubTab] = useState('studio');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || 'GS 2');
  const [customPrompt, setCustomPrompt] = useState('');
  const [selectedPyqId, setSelectedPyqId] = useState('');
  const [marksMode, setMarksMode] = useState('10M');
  const [answerText, setAnswerText] = useState('');
  const [evalResult, setEvalResult] = useState(null);

  // Live QCA countdown timer
  const initialSeconds = marksMode === '10M' ? 420 : marksMode === '15M' ? 660 : marksMode === '20M' ? 900 : 5400;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    setSecondsLeft(marksMode === '10M' ? 420 : marksMode === '15M' ? 660 : marksMode === '20M' ? 900 : 5400);
    setTimerRunning(false);
  }, [marksMode]);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [timerRunning]);

  useEffect(() => {
    if (!initialPrompt) return;
    setSubTab('studio');
    setCustomPrompt(initialPrompt.question || '');
    const pPaper = initialPrompt.paper || '';
    if (pPaper.includes('Essay')) {
      setSubjectId('Essay');
      setMarksMode('Essay');
    } else if (pPaper.includes('4')) {
      setSubjectId(Number(initialPrompt.marks) >= 20 ? 'GS 4 Case Studies' : 'GS 4 Theory');
      setMarksMode(Number(initialPrompt.marks) >= 20 ? '20M' : '10M');
    } else if (pPaper.includes('3')) {
      setSubjectId('GS 3');
      setMarksMode(Number(initialPrompt.marks) >= 15 ? '15M' : '10M');
    } else if (pPaper.includes('1') || pPaper.includes('GS-I')) {
      setSubjectId('GS 1');
      setMarksMode(Number(initialPrompt.marks) >= 15 ? '15M' : '10M');
    } else {
      setSubjectId('GS 2');
      setMarksMode(Number(initialPrompt.marks) >= 15 ? '15M' : '10M');
    }
    setEvalResult(null);
  }, [initialPrompt]);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === subjectId) || subjects[0],
    [subjects, subjectId]
  );

  const mainsQuestions = useMemo(() => {
    const paperKey = subjectId.startsWith('GS 4') ? 'GS 4' : subjectId;
    return (questions || [])
      .filter((q) => (q.paper || '') === paperKey || (paperKey === 'GS 1' && String(q.paper).includes('GS-I')) || (paperKey === 'GS 2' && String(q.paper).includes('GS-II')))
      .slice(0, 60);
  }, [questions, subjectId]);

  const activePromptText = useMemo(() => {
    if (customPrompt.trim()) return customPrompt.trim();
    const chosen = mainsQuestions.find((q) => String(q.id) === String(selectedPyqId)) || mainsQuestions[0];
    return chosen ? `${chosen.question} (${chosen.year} · ${chosen.paper})` : 'Write on any UPSC Mains question from your current syllabus focus.';
  }, [customPrompt, mainsQuestions, selectedPyqId]);

  const targetWords = marksMode === '10M' ? 150 : marksMode === '15M' ? 250 : marksMode === '20M' ? 275 : 1100;
  const wordCount = answerText.trim() ? answerText.trim().split(/\s+/).length : 0;

  const detectedDirectives = useMemo(() => {
    const low = activePromptText.toLowerCase();
    return DIRECTIVE_GUIDE.filter((d) => low.includes(d.key) || d.key.split(' ').some((w) => low.includes(w)));
  }, [activePromptText]);

  const fmtTimer = (secs) => `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  const handleEvaluate = () => {
    const res = evaluateMainsAnswer({
      promptText: activePromptText,
      subjectId,
      answerText,
      targetWords,
    });
    setEvalResult(res);
  };

  const handleSave = () => {
    const evaluated =
      evalResult ||
      evaluateMainsAnswer({ promptText: activePromptText, subjectId, answerText, targetWords });
    setEvalResult(evaluated);
    onSaveDraft({
      id: `draft-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      subject: subjectId,
      marksMode,
      prompt: activePromptText,
      answerText,
      words: evaluated.words,
      score: evaluated.totalOutOf10,
    });
  };

  return (
    <div className="stack">
      <div className="hero-card">
        <div className="hero-eyebrow">
          Empirically Calibrated from {analysis.totalTopperPdfs} Topper Scripts · {analysis.distinctToppers} Toppers (2018–2025)
        </div>
        <h2 className="hero-title">Mains Answer Studio & Topper Copy Playbook</h2>
        <div className="hero-meta">
          {analysis.generatedSummary}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${subTab === 'studio' ? 'btn-primary' : ''}`}
            style={subTab !== 'studio' ? { background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.28)' } : {}}
            onClick={() => setSubTab('studio')}
          >
            <FileText size={14} /> QCA Answer Sheet & Evaluator
          </button>
          <button
            className={`btn btn-sm ${subTab === 'playbook' ? 'btn-primary' : ''}`}
            style={subTab !== 'playbook' ? { background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.28)' } : {}}
            onClick={() => setSubTab('playbook')}
          >
            <Award size={14} /> 5-Year Subject Topper Copies ({analysis.totalTopperPdfs} PDFs Offline)
          </button>
        </div>
      </div>

      {/* Subject Switcher */}
      <div className="tabs">
        {subjects.map((s) => (
          <button
            key={s.id}
            className={`tab-btn ${subjectId === s.id ? 'active' : ''}`}
            onClick={() => {
              setSubjectId(s.id);
              setSelectedPyqId('');
              setCustomPrompt('');
              setEvalResult(null);
            }}
          >
            {s.id} ({s.copies?.length || 0} copies)
          </button>
        ))}
      </div>

      {subTab === 'studio' ? (
        <div className="qca-shell">
          {/* Authentic QCA Practice Space */}
          <div className="stack">
            <div className="card">
              <div className="filter-bar" style={{ marginBottom: 10 }}>
                <select
                  className="select"
                  style={{ maxWidth: '100%', flex: 1 }}
                  value={selectedPyqId}
                  onChange={(e) => {
                    setSelectedPyqId(e.target.value);
                    setCustomPrompt('');
                    setEvalResult(null);
                  }}
                >
                  <option value="">Select {subjectId} UPSC PYQ prompt...</option>
                  {mainsQuestions.map((q) => (
                    <option key={q.id} value={q.id}>
                      [{q.year}] {q.question.slice(0, 110)}...
                    </option>
                  ))}
                </select>
                <select className="select" value={marksMode} onChange={(e) => setMarksMode(e.target.value)}>
                  <option value="10M">10 Marks · 150 Words (7m)</option>
                  <option value="15M">15 Marks · 250 Words (11m)</option>
                  <option value="20M">20 Marks · Case Study (15m)</option>
                  <option value="Essay">125 Marks · Essay 1100w (90m)</option>
                </select>
              </div>
              <input
                className="input"
                style={{ width: '100%' }}
                placeholder="Or paste / type a custom Mains question prompt here..."
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
              />
            </div>

            <div className="qca-paper">
              <div className="qca-question-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
                  <span className="tag tag-primary">{activeSubject?.paper} · Specimen QCA Booklet</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className={`tag ${wordCount > targetWords * 1.15 ? 'tag-rose' : wordCount >= targetWords * 0.75 ? 'tag-emerald' : 'tag-amber'}`}>
                      {wordCount} / {targetWords} Words
                    </span>
                    <span className="tag" style={{ fontFamily: 'var(--font-mono)' }}>
                      <Timer size={12} /> {fmtTimer(secondsLeft)}
                    </span>
                    <button className="btn btn-sm" onClick={() => setTimerRunning((v) => !v)}>
                      {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        setTimerRunning(false);
                        setSecondsLeft(marksMode === '10M' ? 420 : marksMode === '15M' ? 660 : marksMode === '20M' ? 900 : 5400);
                      }}
                    >
                      <RotateCcw size={13} />
                    </button>
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--ink)', lineHeight: 1.5 }}>
                  Q. {activePromptText}
                </div>
              </div>

              <div className="qca-body-grid">
                <div className="qca-margin-rail">
                  Candidates must not write on this margin
                </div>
                <textarea
                  className="qca-lined-area"
                  placeholder={`Follow ${subjectId} Topper Formula:\n\n1) 2-line Intro Anchor (${activeSubject?.introFormula?.slice(0, 90)}...)\n\nI. Boxed Sub-heading 1\n  - Point + Evidence / Case / Article / Data\n\n[Diagram / Flowchart -> Sketch core causal chain or India map]\n\nII. Balanced Challenges / Counter-View\n\nWay Forward: 2-line Constitutional / Institutional closing`}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                />
                <div className="qca-margin-rail right">
                  Do not write anything in this area
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={handleEvaluate}>
                  <Sparkles size={15} /> Evaluate Against Topper Rubric
                </button>
                <button className="btn btn-emerald" onClick={handleSave}>
                  <Save size={15} /> Save Draft ({(state.mainsDrafts || []).length})
                </button>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => { setAnswerText(''); setEvalResult(null); }}>
                Clear QCA Sheet
              </button>
            </div>
          </div>

          {/* Right Intelligence Sidekick & Evaluator */}
          <div className="stack">
            {evalResult && (
              <div className="card" style={{ borderColor: 'var(--primary-border)', background: '#fafbff' }}>
                <div className="card-header">
                  <h3 className="card-title">
                    <Award size={17} color="#4f46e5" /> Topper Rubric Evaluation
                  </h3>
                  <span className="tag tag-primary" style={{ fontSize: 14 }}>
                    {evalResult.totalOutOf10} / 10 Band
                  </span>
                </div>
                <div className="stack" style={{ gap: 8, marginBottom: 14 }}>
                  {(analysis.scoringRubricDimensions || []).map((dim) => {
                    const mapScore =
                      dim.key === 'introPrecision'
                        ? evalResult.breakdown.introScore
                        : dim.key === 'structureVisuals'
                        ? evalResult.breakdown.structScore
                        : dim.key === 'substantiation'
                        ? evalResult.breakdown.subScore
                        : dim.key === 'multiDimensional'
                        ? evalResult.breakdown.depthScore
                        : evalResult.breakdown.concScore;
                    return (
                      <div key={dim.key}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                          <span>{dim.label}</span>
                          <strong>{mapScore} / {dim.max}</strong>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${(mapScore / dim.max) * 100}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="stack" style={{ gap: 8 }}>
                  {evalResult.feedback.map((f, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        gap: 8,
                        alignItems: 'flex-start',
                        padding: '9px 11px',
                        borderRadius: 9,
                        background: f.type === 'good' ? 'var(--emerald-soft)' : 'var(--amber-soft)',
                        fontSize: 12.5,
                      }}
                    >
                      {f.type === 'good' ? (
                        <CheckCircle2 size={15} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : (
                        <AlertTriangle size={15} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                      )}
                      <span>{f.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSubject && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    <BookOpen size={17} /> {activeSubject.id} Blueprint Sidekick
                  </h3>
                  <span className="tag tag-emerald">{activeSubject.topScoringBand.split('(')[0]}</span>
                </div>
                <div className="stack" style={{ gap: 10, fontSize: 13 }}>
                  {detectedDirectives.length > 0 && (
                    <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--primary-soft)' }}>
                      <strong style={{ color: 'var(--primary)' }}>Directive Detected: {detectedDirectives[0].label}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: 12.5 }}>{detectedDirectives[0].rule}</p>
                    </div>
                  )}
                  <div>
                    <strong>2-Line Intro Formula:</strong>
                    <p>{activeSubject.introFormula}</p>
                  </div>
                  <div>
                    <strong>Visual Device Expected:</strong>
                    <p>{activeSubject.visualDevice}</p>
                  </div>
                  <div>
                    <strong>Conclusion Formula:</strong>
                    <p>{activeSubject.conclusionFormula}</p>
                  </div>
                  <div>
                    <strong>Examiner Score Triggers:</strong>
                    <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
                      {activeSubject.examinerTriggers.map((t, idx) => (
                        <li key={idx} style={{ marginBottom: 4 }}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {(state.mainsDrafts || []).length > 0 && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Saved Evaluated Drafts ({state.mainsDrafts.length})</h3>
                </div>
                <div className="stack" style={{ gap: 8 }}>
                  {state.mainsDrafts.slice(0, 5).map((d) => (
                    <div
                      key={d.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                      onClick={() => {
                        setSubjectId(d.subject);
                        setCustomPrompt(d.prompt);
                        setAnswerText(d.answerText);
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                        <span className="tag tag-primary">{d.subject} · {d.words}w</span>
                        <span className="tag tag-emerald">{d.score}/10</span>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 600 }}>{d.prompt.slice(0, 95)}...</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Tab B: Subject-Wise Topper Copies Playbook + Offline PDFs */
        activeSubject && (
          <div className="stack">
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">{activeSubject.paper}</h3>
                  <span className="tag tag-emerald">{activeSubject.topScoringBand}</span>
                </div>
                <div className="stack" style={{ gap: 10, fontSize: 13.5 }}>
                  <div><strong>Timing Benchmarks:</strong> {activeSubject.targetTime10} | {activeSubject.targetTime15}</div>
                  <div><strong>Intro Architecture:</strong> <p>{activeSubject.introFormula}</p></div>
                  <div>
                    <strong>Body Structure (Top 10 Pattern):</strong>
                    <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
                      {activeSubject.bodyArchitecture.map((b, i) => <li key={i} style={{ marginBottom: 5 }}>{b}</li>)}
                    </ul>
                  </div>
                  <div><strong>Visual Micro-Device:</strong> <p>{activeSubject.visualDevice}</p></div>
                  <div><strong>Conclusion Pattern:</strong> <p>{activeSubject.conclusionFormula}</p></div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Empirical Script Evidence & Penalties</h3>
                </div>
                <div className="stack" style={{ gap: 12, fontSize: 13.5 }}>
                  <div style={{ padding: 14, borderRadius: 12, background: 'var(--primary-soft)', border: '1px solid var(--primary-border)' }}>
                    <div style={{ fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>
                      {activeSubject.exemplarExcerpt.topper}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>
                      Topic: {activeSubject.exemplarExcerpt.question}
                    </div>
                    <p style={{ margin: 0, color: 'var(--ink)' }}>{activeSubject.exemplarExcerpt.snippet}</p>
                  </div>

                  <div>
                    <strong>Common Marks Lost (Avoid These):</strong>
                    <ul style={{ margin: '6px 0', paddingLeft: 18, color: 'var(--rose)' }}>
                      {activeSubject.commonPenalties.map((p, i) => <li key={i} style={{ marginBottom: 4 }}>{p}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  Evaluated Topper PDF Copies for {activeSubject.id} ({activeSubject.copies?.length || 0} Offline Copies)
                </h3>
                <span className="tag tag-sky">Instant Local PDF Opening</span>
              </div>
              <div className="grid-2">
                {(activeSubject.copies || []).map((c) => (
                  <a
                    key={c.filename}
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    className="timeline-slot"
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                        <span className="tag tag-primary">{c.topper} ({c.rank})</span>
                        <span className="tag">{c.year}</span>
                        <span className="tag tag-emerald">{c.sizeMB} MB Offline</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{c.title}</div>
                    </div>
                    <ExternalLink size={16} color="#4f46e5" style={{ flexShrink: 0 }} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
