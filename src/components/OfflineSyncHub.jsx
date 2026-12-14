import React, { useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  Download,
  HardDrive,
  ExternalLink,
  Search,
  Copy,
  CheckCircle2,
  AlertCircle,
  Wifi,
  Sparkles,
} from 'lucide-react';
import { docHref } from '../utils/scheduler';
import CollapsibleSection from './CollapsibleSection';

const TOKEN_SNIPPET = `copy(JSON.parse(JSON.stringify(localStorage)).TOKEN || localStorage.getItem('TOKEN') || '')`;

export default function OfflineSyncHub({
  offlineIndex,
  referenceBooks,
  sarrthi,
  onRefreshOffline,
  onSarrthiUpdated,
  onInspectSource,
  notify,
}) {
  const [serverHealth, setServerHealth] = useState(null);
  const [dbStats, setDbStats] = useState(null);
  const [liveIndex, setLiveIndex] = useState(offlineIndex);
  const [token, setToken] = useState('');
  const [ieCookie, setIeCookie] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncingIe, setSyncingIe] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [ieResult, setIeResult] = useState(null);

  const [dlUrl, setDlUrl] = useState('');
  const [dlCategory, setDlCategory] = useState('reference');
  const [dlFilename, setDlFilename] = useState('');
  const [downloading, setDownloading] = useState(false);

  const [catFilter, setCatFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const safeJson = async (res) => {
    if (!res?.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return res.json().catch(() => null);
  };

  const pingServer = async () => {
    try {
      const [hRes, iRes, dbRes] = await Promise.all([
        fetch('/api/health').catch(() => null),
        fetch('/api/offline-index').catch(() => null),
        fetch('/api/db-stats').catch(() => null),
      ]);
      const [hJson, iJson, dbJson] = await Promise.all([
        safeJson(hRes),
        safeJson(iRes),
        safeJson(dbRes),
      ]);
      if (hJson) setServerHealth(hJson);
      if (iJson) {
        setLiveIndex(iJson);
        onRefreshOffline?.(iJson);
      }
      if (dbJson) setDbStats(dbJson);
    } catch {
      setServerHealth({ ok: false });
    }
  };

  useEffect(() => {
    pingServer();
  }, []);

  const handleCopySnippet = () => {
    navigator.clipboard?.writeText(TOKEN_SNIPPET);
    notify?.('Copied enrolled portal browser console token extractor.');
  };

  const handleLiveSync = async () => {
    if (!token.trim()) {
      notify?.('Paste your PenPencil Bearer JWT token from your logged-in course portal first.');
      return;
    }
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch('/api/sync-sarrthi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim() }),
      });
      const json = await res.json();
      setSyncResult(json);
      if (res.ok && json.ok) {
        const sRes = await fetch('/api/sarrthi-live');
        if (sRes.ok) onSarrthiUpdated?.(await sRes.json());
        await pingServer();
        notify?.(`Live Sync complete: ${json.newItems} new items, ${json.pdfsDownloaded} PDFs saved offline.`);
      } else {
        notify?.(json.error || 'Course Portal Live Sync returned an error.');
      }
    } catch (err) {
      setSyncResult({ ok: false, error: err.message });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncIndianExpress = async () => {
    setSyncingIe(true);
    setIeResult(null);
    try {
      const res = await fetch('/api/sync-ie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookie: ieCookie.trim() }),
      });
      const json = await res.json();
      setIeResult(json);
      if (res.ok && json.ok) {
        await pingServer();
        notify?.(`Indian Express synced: ${json.magazinesCount} Digital Plus magazines & ${json.caItemsCount} live items.`);
      } else {
        notify?.(json.error || 'Indian Express sync failed.');
      }
    } catch (err) {
      setIeResult({ ok: false, error: err.message });
    } finally {
      setSyncingIe(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!dlUrl.trim()) return;
    setDownloading(true);
    try {
      const res = await fetch('/api/download-offline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: dlUrl.trim(), category: dlCategory, filename: dlFilename.trim() }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setDlUrl('');
        setDlFilename('');
        await pingServer();
        notify?.(`Saved PDF offline to ${json.url}`);
      } else {
        notify?.(json.error || 'Download failed.');
      }
    } catch (err) {
      notify?.(err.message);
    } finally {
      setDownloading(false);
    }
  };

  const files = liveIndex?.files || liveIndex?.items || [];
  const insightByUrl = useMemo(() => {
    const map = new Map();
    for (const ch of referenceBooks?.chapters || []) {
      if (ch.offlineUrl) map.set(ch.offlineUrl, ch);
    }
    for (const it of sarrthi?.items || []) {
      if (it.offlinePdf) map.set(it.offlinePdf, { ...it, title: it.name, offlineUrl: it.offlinePdf });
    }
    return map;
  }, [referenceBooks, sarrthi]);
  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (catFilter !== 'ALL' && f.category !== catFilter) return false;
      if (!q) return true;
      return (
        f.filename.toLowerCase().includes(q) ||
        (f.title || '').toLowerCase().includes(q) ||
        (f.topper || '').toLowerCase().includes(q) ||
        (f.paper || '').toLowerCase().includes(q) ||
        String(f.year || '').includes(q)
      );
    });
  }, [files, catFilter, search]);

  return (
    <div className="stack">
      <div className="hero-card">
        <div className="hero-eyebrow">Database, Live Press &amp; Course Connectors</div>
        <h2 className="hero-title">UPSC Chakra Data Pipeline &amp; {liveIndex?.totalFiles || 0}-PDF Vault</h2>
        <div className="hero-meta">
          Structured SQLite &amp; Netlify Blobs schema backed by automated daily <strong>10:00 AM IST (04:30 UTC)</strong> syncs (Indian Express Newspaper, Digital Plus, PIB, Budget &amp; RBI) and optional LMS portal import.
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span className="live-sync-pill">
            <Wifi size={14} />{' '}
            {dbStats?.ok
              ? `DB Online · ${dbStats.counts?.pyqQuestions || 5220} PYQs · ${dbStats.counts?.currentAffairs || 117} CA Rows`
              : serverHealth?.ok
              ? `Server Online (Port ${serverHealth.port})`
              : 'Connecting Backend...'}
          </span>
          <span className="tag" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}>
            Toppers: {liveIndex?.counts?.toppers || 0} · UPSC GS: {liveIndex?.counts?.['upsc-papers'] || 0} · NCERT: {liveIndex?.counts?.ncert || 0} · IE Digital+: {liveIndex?.counts?.['ie-digital-plus'] || 0} · History Opt: {liveIndex?.counts?.['history-optional'] || 0}
          </span>
        </div>
      </div>

      {/* Live Connectors */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><RefreshCw size={17} /> Course LMS Portal Sync</h3>
            <span className="tag tag-primary">PenPencil v3 API</span>
          </div>
          <p style={{ fontSize: 13 }}>
            1. Open your enrolled PenPencil course portal and sign in with OTP.<br />
            2. Run the DevTools snippet below to copy your live session JWT.<br />
            3. Paste here to sync classes, tests &amp; PDFs locally.
          </p>
          <div style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
            <code style={{ flex: 1, fontSize: 11.5, padding: '8px 10px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, overflowX: 'auto' }}>
              {TOKEN_SNIPPET}
            </code>
            <button className="btn btn-sm" onClick={handleCopySnippet}>
              <Copy size={13} /> Copy
            </button>
          </div>
          <textarea
            className="input"
            rows={2}
            style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: 12, marginBottom: 12 }}
            placeholder="Paste enrolled portal Bearer JWT token (starts with eyJ...)..."
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <button className="btn btn-primary" onClick={handleLiveSync} disabled={syncing}>
            <RefreshCw size={15} /> {syncing ? 'Syncing Course Batches & PDFs...' : 'Pull Live Course & Download PDFs'}
          </button>

          {syncResult && (
            <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 10, background: syncResult.ok ? 'var(--emerald-soft)' : 'var(--rose-soft)', fontSize: 13 }}>
              {syncResult.ok ? (
                <div>
                  <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Synced {syncResult.batchesSynced} batches · {syncResult.newItems} new catalog entries ·{' '}
                  <strong>{syncResult.pdfsDownloaded}</strong> PDFs downloaded offline.
                </div>
              ) : (
                <div>
                  <AlertCircle size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  {syncResult.error}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Indian Express Digital Plus Sync */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><RefreshCw size={17} /> Indian Express Digital Plus Sync</h3>
            <span className="tag tag-emerald">Digital+ · UPSC · ePaper</span>
          </div>
          <p style={{ fontSize: 13 }}>
            Pulls magazines from <a href="https://indianexpress.com/digital-plus/" target="_blank" rel="noreferrer">indianexpress.com/digital-plus</a>, UPSC Express &amp; Editorials. Optionally pass your subscriber session Cookie for member-only ePaper modules.
          </p>
          <textarea
            className="input"
            rows={2}
            style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: 12, margin: '10px 0 12px' }}
            placeholder="Optional: paste Indian Express Cookie string from logged-in session..."
            value={ieCookie}
            onChange={(e) => setIeCookie(e.target.value)}
          />
          <button className="btn btn-emerald" onClick={handleSyncIndianExpress} disabled={syncingIe}>
            <RefreshCw size={15} /> {syncingIe ? 'Pulling IE Digital Plus & News...' : 'Sync Indian Express Magazines & News'}
          </button>
          {ieResult && (
            <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 10, background: ieResult.ok ? 'var(--emerald-soft)' : 'var(--rose-soft)', fontSize: 13 }}>
              {ieResult.ok
                ? `Synced ${ieResult.magazinesCount} Digital Plus magazines & ${ieResult.caItemsCount} live items.`
                : ieResult.error}
            </div>
          )}
        </div>
      </div>

      {/* Save Any Referenced PDF Offline */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title"><Download size={17} /> Save Reference / Note PDF Offline</h3>
          <span className="tag tag-emerald">Verified %PDF Guard</span>
        </div>
        <div className="grid-3">
          <div className="form-field">
            <label>Direct PDF URL</label>
            <input
              className="input"
              placeholder="https://.../document.pdf"
              value={dlUrl}
              onChange={(e) => setDlUrl(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label>Folder Category</label>
            <select className="select" style={{ maxWidth: '100%' }} value={dlCategory} onChange={(e) => setDlCategory(e.target.value)}>
              <option value="reference">Reference Books / ARC</option>
              <option value="sarrthi">Course Notes</option>
              <option value="upsc-papers">UPSC Papers</option>
            </select>
          </div>
          <div className="form-field">
            <label>Save As Filename (optional)</label>
            <input
              className="input"
              placeholder="e.g. Economic-Survey-2026.pdf"
              value={dlFilename}
              onChange={(e) => setDlFilename(e.target.value)}
            />
          </div>
        </div>
        <button className="btn btn-emerald" onClick={handleDownloadPdf} disabled={downloading}>
          <Download size={15} /> {downloading ? 'Verifying & Saving...' : 'Save PDF to Offline Library'}
        </button>
      </div>

      {/* Offline Library Search & Vault (Collapsed list by default) */}
      <CollapsibleSection
        defaultOpen={false}
        title={`Complete Offline & Cloud PDF Vault (${filteredFiles.length} / ${files.length} files)`}
        badge="Full Vault"
        icon={<HardDrive size={17} color="#4f46e5" />}
      >
        <div className="card-header" style={{ marginBottom: 10 }}>
          <div className="tabs" style={{ marginBottom: 0, borderBottom: 0, paddingBottom: 0 }}>
            {[
              ['ALL', `All (${files.length})`],
              ['reference', `Split Ref Chs (${liveIndex?.counts?.reference || 0})`],
              ['sarrthi', `Sarrthi PDFs (${liveIndex?.counts?.sarrthi || 0})`],
              ['ncert', `NCERT (${liveIndex?.counts?.ncert || 0})`],
              ['toppers', `Topper Copies (${liveIndex?.counts?.toppers || 0})`],
              ['upsc-papers', `UPSC GS (${liveIndex?.counts?.['upsc-papers'] || 0})`],
              ['ie-digital-plus', `IE Digital+ (${liveIndex?.counts?.['ie-digital-plus'] || 0})`],
              ['history-optional', `History Opt (${liveIndex?.counts?.['history-optional'] || 0})`],
            ].map(([k, label]) => (
              <button
                key={k}
                className={`tab-btn ${catFilter === k ? 'active' : ''}`}
                onClick={() => setCatFilter(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-bar">
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--muted)' }} />
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Search topper name (Ishita, Aditya, Shakti, Shruti...), year, paper, or file..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="grid-2">
          {filteredFiles.slice(0, 80).map((f) => {
            const matchedInsight = insightByUrl.get(f.url);
            return (
              <div
                key={f.url}
                className="timeline-slot"
                style={{ justifyContent: 'space-between', alignItems: 'center' }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="tag tag-primary">{f.category}</span>
                    {f.paper && <span className="tag tag-sky">{f.paper}</span>}
                    {f.year && <span className="tag">{f.year}</span>}
                    <span className="tag tag-emerald">{f.sizeMB} MB</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)' }}>
                    {matchedInsight?.title || f.title || f.filename}
                  </div>
                  <div className="meta-line">{matchedInsight?.bookTitle || matchedInsight?.subject || f.source || f.relativePath || f.filename}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0, marginLeft: 10 }}>
                  {matchedInsight && onInspectSource && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onInspectSource(matchedInsight)}
                    >
                      <Sparkles size={13} /> Insights
                    </button>
                  )}
                  {docHref(f.url, f.remoteUrl || matchedInsight?.portalUrl || matchedInsight?.remoteUrl || '') && (
                    <a
                      href={docHref(f.url, f.remoteUrl || matchedInsight?.portalUrl || matchedInsight?.remoteUrl || '')}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm"
                      title="Open PDF"
                    >
                      PDF <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CollapsibleSection>
    </div>
  );
}
