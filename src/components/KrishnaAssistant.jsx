import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  X,
  Send,
  Sparkles,
  BookOpen,
  ExternalLink,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Zap,
  Compass,
  FileText,
} from 'lucide-react';
import { docHref } from '../utils/scheduler';

const SKILL_PROMPTS = [
  { label: 'Today’s Study Digest', prompt: 'Show today’s aligned daily digest with lectures, notes, PYQs & topper additions' },
  { label: 'Laxmikanth Preamble', prompt: 'Search M. Laxmikanth Preamble and Fundamental Rights key facts' },
  { label: 'History Optional Maps', prompt: 'Show History Optional map sites and Shruti Sharma notes on Mauryan / Ashoka' },
  { label: 'Grade Sample Answer', prompt: 'Grade my answer: Under Article 368, Basic Structure doctrine propounded in Kesavananda Bharati (1973) limits constituent power. However constitutional silences create judicial overreach debates. Way forward requires harmonious institutional balance.' },
  { label: 'Swap Modules (Polity + Eco)', prompt: 'Swap active modules to Indian Polity and Indian Economy' },
  { label: 'DB & Live CA Status', prompt: 'Show database stats and latest Current Affairs updates' },
];

export default function KrishnaAssistant({
  open,
  initialPrompt = '',
  onClose,
  onRunPrompt,
  onInspectSource,
}) {
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      skills: ['UPSC Chakra Coach', 'Topic & Mains Tutor', 'History Optional', 'Cloud Drive Vault'],
      reply:
        'Namaste! I am **Krishna Assistant**, your Super Agent connected across **541 Split Reference Chapters**, **474 Vision-OCR Sarrthi Notes**, **5,220 UPSC PYQs**, **90 SelfStudyHistory Briefs**, **Rank 1–10 Topper Notebooks**, and your live **Dual-Module Roadmap**.\n\nGive me any command in plain English: inspect or customize your schedule, swap active parallel modules, search Laxmikanth/Spectrum/Shankar/Vivek Singh, evaluate a Mains answer, or export today’s HTML briefing.',
      sources: [],
      actionButtons: [],
      executedActions: [],
    },
  ]);

  const listRef = useRef(null);

  useEffect(() => {
    if (open && initialPrompt) {
      submitPrompt(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (!open) return null;

  async function submitPrompt(text) {
    const clean = String(text || '').trim();
    if (!clean || busy) return;
    setMessages((prev) => [...prev, { role: 'user', reply: clean }]);
    setInput('');
    setBusy(true);
    try {
      const res = await onRunPrompt(clean);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          skills: res.skills || ['Krishna Super Agent'],
          reply: res.reply,
          sources: res.sources || [],
          actionButtons: res.actionButtons || [],
          executedActions: res.executedActions || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          skills: ['System Recovery'],
          reply: `Encountered an issue running that action: ${err.message}`,
          sources: [],
          actionButtons: [],
          executedActions: [],
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="krishna-backdrop" onClick={onClose}>
      <aside
        className={`krishna-drawer ${expanded ? 'expanded' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Krishna Assistant Super Agent"
      >
        <div className="krishna-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div className="krishna-avatar">
              <Bot size={20} color="#fff" />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: '#fff', lineHeight: 1.2 }}>
                Krishna Assistant · Super Agent
              </div>
              <div style={{ fontSize: 11.5, color: '#c7d2fe' }}>
                Coach · Daily Digest · Topic &amp; Mains Grader · History Opt · Cloud Drive DB
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="hero-chip-btn"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? 'Compact Drawer' : 'Expand Workspace'}
            >
              {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
            <button type="button" className="hero-chip-btn" onClick={onClose} aria-label="Close Krishna Assistant">
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Connected Skill Pills */}
        <div className="krishna-quick-strip">
          {SKILL_PROMPTS.map((sp) => (
            <button
              key={sp.label}
              type="button"
              className="krishna-quick-chip"
              onClick={() => submitPrompt(sp.prompt)}
            >
              <Zap size={11} color="#4f46e5" /> {sp.label}
            </button>
          ))}
        </div>

        {/* Message Stream */}
        <div className="krishna-messages" ref={listRef}>
          {messages.map((m, idx) => (
            <div key={idx} className={`krishna-msg ${m.role === 'user' ? 'user' : 'assistant'}`}>
              {m.role === 'assistant' && m.skills?.length > 0 && (
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 6 }}>
                  {m.skills.map((sk) => (
                    <span key={sk} className="tag tag-primary" style={{ fontSize: 10.5, padding: '2px 7px' }}>
                      <Compass size={10} /> {sk}
                    </span>
                  ))}
                </div>
              )}

              {Array.isArray(m.executedActions) && m.executedActions.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                  {m.executedActions.map((act, ai) => (
                    <span key={ai} className="tag tag-emerald" style={{ fontSize: 11 }}>
                      <CheckCircle2 size={12} /> Executed: {act}
                    </span>
                  ))}
                </div>
              )}

              <div className="krishna-msg-text">
                {String(m.reply || '')
                  .split('\n')
                  .map((line, li) => (
                    <div key={li} style={{ minHeight: line.trim() ? 'auto' : 6 }}>
                      {line.split(/(\*\*.*?\*\*)/g).map((part, pi) =>
                        part.startsWith('**') && part.endsWith('**') ? (
                          <strong key={pi}>{part.slice(2, -2)}</strong>
                        ) : (
                          <React.Fragment key={pi}>{part}</React.Fragment>
                        )
                      )}
                    </div>
                  ))}
              </div>

              {Array.isArray(m.sources) && m.sources.length > 0 && (
                <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px dashed var(--border)' }}>
                  <div className="small" style={{ fontWeight: 700, marginBottom: 6, color: 'var(--ink)' }}>
                    Verified Exact-Match Sources ({m.sources.length})
                  </div>
                  <div className="source-chip-grid">
                    {m.sources.map((src, si) => {
                      const href = docHref(src.offlineUrl, src.portalUrl);
                      return (
                        <div key={si} className="source-chip">
                          <button
                            type="button"
                            className="source-chip-main"
                            onClick={() => src.raw && onInspectSource?.(src.raw)}
                          >
                            {src.kind?.includes('Ref') || src.kind?.includes('Book') ? (
                              <BookOpen size={12} color="#059669" />
                            ) : (
                              <FileText size={12} color="#4f46e5" />
                            )}
                            <span>{src.title}</span>
                            {src.confidence ? (
                              <span className="tag tag-emerald" style={{ fontSize: 10, padding: '1px 5px', marginLeft: 4 }}>
                                {src.confidence}%
                              </span>
                            ) : null}
                          </button>
                          {href && (
                            <a href={href} target="_blank" rel="noreferrer" className="source-chip-pdf" title="Open in Cloud / Vault">
                              PDF <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {Array.isArray(m.actionButtons) && m.actionButtons.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  {m.actionButtons.map((ab, bi) => (
                    <button key={bi} type="button" className="btn btn-sm btn-primary" onClick={ab.onClick}>
                      <Sparkles size={12} /> {ab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {busy && (
            <div className="krishna-msg assistant">
              <span className="small muted">Searching 541 chapters, 474 OCR handouts, 5,220 PYQs &amp; app skills...</span>
            </div>
          )}
        </div>

        <form
          className="krishna-composer"
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(input);
          }}
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitPrompt(input);
              }
            }}
            placeholder="Command Krishna Assistant: ask anything across Laxmikanth, Sarrthi notes, PYQs, History Optional, or say 'Schedule 60m Polity at 18:00'..."
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>
            <Send size={15} />
          </button>
        </form>
      </aside>
    </div>
  );
}
