"use client";
import { useEffect, useRef, useState } from "react";

// Concentric bisection waves visualize narrowing a sorted interval without revealing steps.
const contours = Array.from({ length: 18 }, (_, i) => {
  const radius = 16 + i * 3.4;
  return (
    Array.from({ length: 121 }, (_, j) => {
      const t = (2 * Math.PI * j) / 120;
      const r = radius * (1 + 0.1 * Math.cos(3 * t + i * 0.12));
      return (
        (j ? "L" : "M") +
        (130 + 1.18 * r * Math.cos(t)).toFixed(2) +
        " " +
        (94 + 0.84 * r * Math.sin(t)).toFixed(2)
      );
    }).join(" ") + "Z"
  );
});

export function SearchSignal() {
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!("IntersectionObserver" in window) || !frame.current) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frame} className="optics" data-paused={paused || !visible}>
      <svg
        viewBox="0 0 260 188"
        aria-hidden="true"
        focusable="false"
        className="optics-art"
      >
        <defs>
          <linearGradient id="contour-ink" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#56f0c8" />
            <stop offset="55%" stopColor="#a89cff" />
            <stop offset="100%" stopColor="#ffad78" />
          </linearGradient>
        </defs>
        <g
          className="contour-field optic-plate"
          fill="none"
          stroke="url(#contour-ink)"
        >
          {contours.map((d, i) => (
            <path
              d={d}
              key={i}
              strokeWidth={i % 5 === 0 ? 1.5 : 0.75}
              opacity={0.32 + (i % 5) * 0.1}
            />
          ))}
        </g>
        <g fill="none" stroke="#6d87a8" strokeWidth="0.8" opacity="0.7">
          <path d="M8 94h44m156 0h44M130 6v14m0 148v14" />
          <circle
            cx="130"
            cy="94"
            r="26"
            stroke="#9e93ff"
            strokeWidth="0.9"
            strokeDasharray="4 6"
            className="optic-ring-spin"
          />
          <circle
            cx="130"
            cy="94"
            r="11"
            stroke="#56f0c8"
            strokeWidth="1"
            className="optic-ping"
          />
          <circle cx="130" cy="94" r="5" stroke="#56f0c8" strokeWidth="1.2" />
        </g>
      </svg>
      <button
        type="button"
        className="motion-switch"
        aria-label={
          paused ? "Resume background animation" : "Pause background animation"
        }
        title={paused ? "Resume motion" : "Pause motion"}
        onClick={() => setPaused((p) => !p)}
      >
        <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span>
      </button>
    </div>
  );
}
