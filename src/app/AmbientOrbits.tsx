"use client";

/**
 * Lightweight, GPU-composited SVG/CSS ambient motion graphics layer
 * shared across Overview (/) and Studio (/lab).
 */
export function AmbientOrbits() {
  return (
    <div className="ambient-layer" aria-hidden="true">
      <div className="ambient-orb orb-mint" />
      <div className="ambient-orb orb-violet" />
      <div className="ambient-orb orb-amber" />
      <svg
        className="ambient-vectors"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="amb-ring-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4ef2c8" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#9e93ff" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#ffb27d" stopOpacity="0.18" />
          </linearGradient>
        </defs>
        <g className="amb-orbit-slow" fill="none" stroke="url(#amb-ring-a)">
          <circle cx="1180" cy="180" r="210" strokeWidth="1" strokeDasharray="6 10" />
          <circle cx="1180" cy="180" r="285" strokeWidth="0.7" strokeDasharray="2 14" />
        </g>
        <g className="amb-orbit-rev" fill="none" stroke="url(#amb-ring-a)">
          <circle cx="190" cy="640" r="170" strokeWidth="0.9" strokeDasharray="5 11" />
          <circle cx="190" cy="640" r="235" strokeWidth="0.6" strokeDasharray="3 16" />
        </g>
        <line
          className="amb-scan-line"
          x1="0"
          y1="260"
          x2="1440"
          y2="260"
          stroke="rgba(78, 242, 200, 0.08)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
