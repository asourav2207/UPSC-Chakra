import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

/**
 * Reusable collapsible wrapper (collapsed by default to keep screens compact and modern).
 */
export default function CollapsibleSection({
  title,
  subtitle = '',
  badge = '',
  icon = null,
  defaultOpen = false,
  actions = null,
  children,
  className = '',
  bodyStyle = {},
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className={`card collapsible-card ${open ? 'is-open' : 'is-collapsed'} ${className}`.trim()}>
      <div
        className="collapsible-header"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((v) => !v);
          }
        }}
      >
        <div className="collapsible-title-row">
          <span className="collapsible-chevron" aria-hidden="true">
            {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
          {icon}
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 className="card-title" style={{ margin: 0 }}>{title}</h3>
              {badge ? <span className="tag tag-indigo" style={{ fontSize: 11 }}>{badge}</span> : null}
            </div>
            {subtitle ? <div className="meta-line" style={{ marginTop: 2 }}>{subtitle}</div> : null}
          </div>
        </div>
        <div
          className="collapsible-actions"
          onClick={(e) => e.stopPropagation()}
        >
          {actions}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Hide' : 'Expand'}
          </button>
        </div>
      </div>

      {open && (
        <div className="collapsible-body" style={bodyStyle}>
          {children}
        </div>
      )}
    </section>
  );
}
