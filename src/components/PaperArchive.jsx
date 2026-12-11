import React, { useState, useMemo } from 'react';
import { Search, ExternalLink, CalendarPlus } from 'lucide-react';

export default function PaperArchive({ papers, onSchedule }) {
  const [stage, setStage] = useState('All');
  const [year, setYear] = useState('All');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(40);

  const stages = ['All', 'Preliminary', 'Main'];
  const years = Array.from({ length: 27 }, (_, i) => 2026 - i);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return papers
      .filter((p) => {
        if (stage !== 'All' && !p.stage.toLowerCase().includes(stage.toLowerCase())) return false;
        if (year !== 'All' && String(p.year) !== String(year)) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          String(p.year).includes(q)
        );
      })
      .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  }, [papers, stage, year, query]);

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: 18 }}>Official UPSC Civil Services Paper Archive ({papers.length.toLocaleString()} Papers · 2000–2026)</h2>
            <div className="meta-line">
              Direct links to official UPSC PDFs (Prelims GS, CSAT, Mains GS 1–4, Essay, Optionals, Qualifying Languages)
            </div>
          </div>
        </div>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--muted)' }} />
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Search paper title (e.g., General Studies, Essay, Anthropology, PSIR)..."
              value={query}
              onChange={(e) => { setQuery(e.target.value); setLimit(40); }}
            />
          </div>
          <select className="select" value={stage} onChange={(e) => { setStage(e.target.value); setLimit(40); }}>
            {stages.map((s) => <option key={s} value={s}>{s === 'All' ? 'All Stages' : s}</option>)}
          </select>
          <select className="select" value={year} onChange={(e) => { setYear(e.target.value); setLimit(40); }}>
            <option value="All">All Years</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="meta-line">Showing {Math.min(limit, filtered.length)} of {filtered.length.toLocaleString()} matching papers</div>

      <div className="grid-2">
        {filtered.slice(0, limit).map((p, idx) => (
          <article key={idx} className="card" style={{ padding: '15px 18px' }}>
            <div className="meta-line" style={{ marginBottom: 5 }}>
              <span className="tag tag-primary">{p.year}</span>
              <span className="tag">{p.stage}</span>
              {p.category && <span className="tag tag-sky">{p.category}</span>}
              {p.size && <span className="tag">{p.size}</span>}
            </div>
            <h3 style={{ fontSize: 15.5, marginBottom: 10 }}>{p.title}</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a className="btn btn-sm btn-primary" href={p.url} target="_blank" rel="noopener noreferrer">
                Open Official PDF <ExternalLink size={12} />
              </a>
              <button className="btn btn-sm" onClick={() => onSchedule(`Timed Paper: ${p.year} ${p.title}`, `paper:${idx}`)}>
                <CalendarPlus size={13} /> Schedule Timed Attempt
              </button>
            </div>
          </article>
        ))}
      </div>

      {filtered.length > limit && (
        <button className="btn" style={{ alignSelf: 'center' }} onClick={() => setLimit((l) => l + 50)}>
          Load 50 More Papers ({filtered.length - limit} remaining)
        </button>
      )}
    </div>
  );
}
