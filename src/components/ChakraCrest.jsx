import React from 'react';

export default function ChakraCrest({ size = 44, variant = 'dark', showWordmark = true, compact = false }) {
  const spokeAngles = Array.from({ length: 24 }, (_, i) => i * 15);
  const uid = variant === 'light' ? 'ckLight' : 'ckDark';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: compact ? 10 : 14 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="chakra-emblem-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="48%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
          <radialGradient id={`${uid}-core`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="45%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </radialGradient>
        </defs>

        {/* Outer Sacred Geometry Halo */}
        <circle cx="50" cy="50" r="46" stroke={`url(#${uid}-ring)`} strokeWidth="2.2" strokeDasharray="4 3" opacity="0.72" />
        <circle cx="50" cy="50" r="40" fill={`url(#${uid}-core)`} stroke={`url(#${uid}-ring)`} strokeWidth="2.8" />

        {/* 24 Dharma Spokes */}
        <g className="chakra-spokes-spin" style={{ transformOrigin: '50px 50px' }}>
          {spokeAngles.map((deg) => (
            <line
              key={deg}
              x1="50"
              y1="50"
              x2="50"
              y2="13.5"
              stroke="#FDE68A"
              strokeWidth={deg % 30 === 0 ? '1.8' : '1.0'}
              strokeLinecap="round"
              opacity={deg % 30 === 0 ? '0.95' : '0.62'}
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
        </g>

        {/* Center Lotus Hub */}
        <circle cx="50" cy="50" r="14" fill="#1E1B4B" stroke="#FDE68A" strokeWidth="2.2" />
        <circle cx="50" cy="50" r="5.5" fill="#FDE68A" />
      </svg>

      {showWordmark && (
        <div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: compact ? 16 : 22,
              letterSpacing: '-0.025em',
              lineHeight: 1.1,
              color: variant === 'light' ? '#ffffff' : 'var(--ink)',
            }}
          >
            UPSC <span style={{ color: variant === 'light' ? '#fde68a' : '#4f46e5' }}>CHAKRA</span>
          </div>
          <div
            style={{
              fontSize: compact ? 10 : 11.5,
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              color: variant === 'light' ? '#c7d2fe' : 'var(--muted)',
              marginTop: 2,
            }}
          >
            यूपीएससी चक्र · संकल्प व सिद्धि
          </div>
        </div>
      )}
    </div>
  );
}
