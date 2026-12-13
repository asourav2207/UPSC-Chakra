import React, { useEffect, useState } from 'react';
import {
  X, FileText, ExternalLink, BookOpen, Sparkles, CheckCircle2,
  Target, Layers, FileSearch, ArrowUpRight
} from 'lucide-react';
import { docHref } from '../utils/scheduler.js';

export default function SourceInsightModal({
  source,
  onClose,
  onJumpToPyq,
  onJumpToTopic,
}) {
  const [fullText, setFullText] = useState('');
  const [loadingFull, setLoadingFull] = useState(false);
  const [showFull, setShowFull] = useState(false);

  useEffect(() => {
    setFullText('');
    setShowFull(false);
    setLoadingFull(false);
  }, [source?.id, source?.offlineUrl, source?.title]);

  useEffect(() => {
    if (!source) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [source, onClose]);

  if (!source) return null;

  const isRef = Boolean(source.bookTitle || source.bookCategory || String(source.id || '').startsWith('REF-'));
  const offlineUrl = source.offlineUrl || source.offlinePdf || '';
  const portalUrl = source.portalUrl || source.remoteUrl || source.cloudUrl || source.url || '';
  const primaryHref = docHref(offlineUrl, portalUrl);
  const microTopicId = source.primaryMicroTopicId || source.microTopicId || '';

  const keyConcepts = Array.isArray(source.keyConcepts) ? source.keyConcepts : [];
  const prelimsFacts = Array.isArray(source.prelimsFacts) ? source.prelimsFacts : [];
  const mainsApps = Array.isArray(source.mainsApplications) ? source.mainsApplications : [];

  const handleLoadFullText = async () => {
    if (showFull) {
      setShowFull(false);
      return;
    }
    if (fullText) {
      setShowFull(true);
      return;
    }
    if (!source.id) {
      setShowFull(true);
      return;
    }
    setLoadingFull(true);
    try {
      const res = await fetch(`/api/reference-chapter?id=${encodeURIComponent(source.id)}`);
      if (res.ok) {
        const data = await res.json();
        const txt = data?.chapter?.fullText || data?.resource?.fullText || data?.fullText || source.excerpt || '';
        setFullText(txt);
      } else {
        setFullText(source.excerpt || 'Full extracted text is stored in local SQLite (`db/upsc_chakra.db`).');
      }
    } catch {
      setFullText(source.excerpt || '');
    } finally {
      setLoadingFull(false);
      setShowFull(true);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={source.title || source.name || 'Source Insights'} onClick={onClose}>
      <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span className="tag tag-primary">
                {isRef ? (source.bookCategory || 'Reference Book Chapter') : (source.kind || 'Sarrthi Resource')}
              </span>
              {source.paper && <span className="tag tag-sky">{source.paper}</span>}
              {source.subject && <span className="tag">{source.subject}</span>}
              {microTopicId && <span className="tag tag-amber mono">{microTopicId}</span>}
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: '1.3rem', lineHeight: 1.35, color: 'var(--ink)' }}>
              {source.chNum ? `Ch. ${source.chNum}: ` : ''}{source.title || source.name}
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 13, color: 'var(--muted)' }}>
              {source.bookTitle && (
                <span><BookOpen size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />{source.bookTitle}</span>
              )}
              {source.unit && !source.bookTitle && (
                <span><Layers size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />{source.unit}</span>
              )}
              {source.startPage && source.endPage && (
                <span>Pages {source.startPage}–{source.endPage} ({source.pageCount} pp)</span>
              )}
              {!source.startPage && source.pageCount ? <span>{source.pageCount} pages</span> : null}
              {source.sizeMB ? <span>{source.sizeMB} MB PDF</span> : null}
            </div>
          </div>

          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close source insights">
            <X size={16} /> Close
          </button>
        </div>

        <div className="insight-actions-bar">
          {primaryHref ? (
            <a href={primaryHref} target="_blank" rel="noreferrer" className="btn btn-primary">
              <FileText size={15} /> {offlineUrl && primaryHref === offlineUrl ? 'Open Chapter PDF (Offline Vault)' : 'Open PDF Resource'} <ArrowUpRight size={14} />
            </a>
          ) : (
            <span className="tag tag-sky">Full DB Text &amp; Insights Live Online · Raw split PDF available in Local Offline Vault</span>
          )}
          {portalUrl && portalUrl !== primaryHref && (
            <a href={portalUrl} target="_blank" rel="noreferrer" className="btn">
              <ExternalLink size={15} /> Open on Sarrthi Portal
            </a>
          )}
          {microTopicId && onJumpToTopic && (
            <button type="button" className="btn" onClick={() => { onJumpToTopic(microTopicId); onClose?.(); }}>
              <Layers size={15} /> Open Topic Hub ({microTopicId})
            </button>
          )}
          {microTopicId && onJumpToPyq && (
            <button type="button" className="btn" onClick={() => { onJumpToPyq(microTopicId); onClose?.(); }}>
              <Target size={15} /> Practice PYQs ({microTopicId})
            </button>
          )}
        </div>

        <div className="insight-body-grid">
          {source.coreSummary && (
            <div className="insight-card">
              <div className="insight-card-title">
                <Sparkles size={15} color="#4f46e5" /> Core Knowledge Summary
              </div>
              <p style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.7, color: 'var(--ink-secondary)' }}>{source.coreSummary}</p>
            </div>
          )}

          {keyConcepts.length > 0 && (
            <div className="insight-card">
              <div className="insight-card-title">
                <CheckCircle2 size={15} color="#059669" /> Key Concepts & Terminology ({keyConcepts.length})
              </div>
              <div className="pill-row">
                {keyConcepts.map((kc, idx) => (
                  <span key={idx} className="tag tag-emerald">
                    {kc}
                  </span>
                ))}
              </div>
            </div>
          )}

          {prelimsFacts.length > 0 && (
            <div className="insight-card">
              <div className="insight-card-title">
                <Target size={15} color="#d97706" /> Prelims High-Yield Pointers ({prelimsFacts.length})
              </div>
              <ul className="insight-list">
                {prelimsFacts.map((pf, idx) => (
                  <li key={idx}>{pf}</li>
                ))}
              </ul>
            </div>
          )}

          {mainsApps.length > 0 && (
            <div className="insight-card">
              <div className="insight-card-title">
                <BookOpen size={15} color="#0284c7" /> Mains Dimensions & Analytical Takeaways
              </div>
              <ul className="insight-list">
                {mainsApps.map((ma, idx) => (
                  <li key={idx}>{ma}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="insight-card" style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
            <div className="insight-card-title" style={{ marginBottom: 0 }}>
              <FileSearch size={15} color="#4f46e5" /> Indexed DB Text Preview
            </div>
            <button type="button" className="btn btn-sm" onClick={handleLoadFullText}>
              {loadingFull ? 'Loading DB Text...' : showFull ? 'Collapse Full DB Text' : 'Expand Full Indexed Text'}
            </button>
          </div>
          <pre className="insight-pre">
            {showFull ? (fullText || source.excerpt || 'No preview available.') : (source.excerpt || 'Open the attached PDF above for full visual reading.')}
          </pre>
        </div>
      </div>
    </div>
  );
}
