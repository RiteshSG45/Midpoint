"use client";
import { useEffect, useState } from "react";
import { card, trace } from "../lib/card";

const STEP_NOTES = [
  "arr[4] = 23 < 31 — discard left half, set low = 5",
  "arr[6] = 38 > 31 — discard right half, set high = 5",
  "arr[5] = 31 === 31 — target locked in 3 inspections",
];

export function HeroMotion() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setStep((prev) => (prev + 1) % trace.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [paused]);

  const [low, high, mid, val] = trace[step];
  const n = card.array.length;
  const leftPct = (low / n) * 100;
  const widthPct = ((high - low + 1) / n) * 100;
  const midPct = ((mid + 0.5) / n) * 100;
  const found = val === card.target;

  return (
    <div
      className="hero-motion"
      data-paused={paused}
      aria-label="Animated binary search bisection preview"
    >
      <div className="hm-top">
        <div className="hm-title">
          <span className="hm-pulse" aria-hidden="true" />
          <span>LIVE BISECTION TRACE</span>
        </div>
        <div className="hm-controls">
          <div className="hm-steps" role="group" aria-label="Trace step">
            {trace.map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={idx === step ? "is-active" : ""}
                onClick={() => {
                  setPaused(true);
                  setStep(idx);
                }}
              >
                0{idx + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="hm-pause"
            aria-label={paused ? "Play trace preview" : "Pause trace preview"}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
        </div>
      </div>

      <div className="hm-svg-stage" aria-hidden="true">
        <svg viewBox="0 0 360 112" className="hm-svg">
          <defs>
            <linearGradient id="hm-beam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#56f0c8" stopOpacity="0.15" />
              <stop offset="50%" stopColor="#56f0c8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#ffad78" stopOpacity="0.35" />
            </linearGradient>
            <radialGradient id="hm-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#56f0c8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#56f0c8" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g className="hm-gridlines" stroke="rgba(148,176,220,0.12)" strokeWidth="1">
            <line x1="0" y1="28" x2="360" y2="28" />
            <line x1="0" y1="56" x2="360" y2="56" />
            <line x1="0" y1="84" x2="360" y2="84" />
          </g>
          <circle
            cx={(midPct / 100) * 360}
            cy="56"
            r="52"
            fill="url(#hm-halo)"
            className="hm-svg-move"
          />
          <path
            d={`M ${(leftPct / 100) * 360 + 8} 96 Q ${(midPct / 100) * 360} 18 ${((leftPct + widthPct) / 100) * 360 - 8} 96`}
            fill="none"
            stroke="url(#hm-beam)"
            strokeWidth="2"
            strokeDasharray="5 5"
            className="hm-arc"
          />
          <line
            x1={(midPct / 100) * 360}
            y1="14"
            x2={(midPct / 100) * 360}
            y2="104"
            stroke={found ? "#56f0c8" : "#ffad78"}
            strokeWidth="1.5"
            strokeDasharray="3 3"
            className="hm-svg-move"
          />
          <circle
            cx={(midPct / 100) * 360}
            cy="56"
            r="6"
            fill={found ? "#56f0c8" : "#ffad78"}
            className="hm-svg-move"
          />
        </svg>
      </div>

      <div className="hm-array">
        {card.array.map((v, i) => {
          const isMid = i === mid;
          const inRange = i >= low && i <= high;
          const tags: string[] = [];
          if (i === low) tags.push("L");
          if (i === mid) tags.push("M");
          if (i === high) tags.push("H");
          return (
            <div
              key={i}
              className={
                "hm-cell " +
                (isMid ? (found ? "is-found" : "is-mid") : inRange ? "is-in" : "is-out")
              }
            >
              <b>{v}</b>
              <small>{i}</small>
              <span>{tags.join("·")}</span>
            </div>
          );
        })}
      </div>

      <div className="hm-bracket-track" aria-hidden="true">
        <div
          className="hm-bracket-fill"
          style={{
            left: `${leftPct}%`,
            width: `${widthPct}%`,
          }}
        />
        <i
          className="hm-bracket-dot"
          style={{ left: `${midPct}%` }}
        />
      </div>

      <div className="hm-readout">
        <div className="hm-pointers">
          <span>
            low <b>{low}</b>
          </span>
          <span>
            mid <b>{mid}</b>
          </span>
          <span>
            high <b>{high}</b>
          </span>
          <span className="hm-target-pill">target 31</span>
        </div>
        <p>{STEP_NOTES[step]}</p>
      </div>

      <div className="hm-compare">
        <div>
          <span>Binary Search · O(log n)</span>
          <b>3 checks</b>
        </div>
        <div className="hm-bars" aria-hidden="true">
          <i className="hm-bar-fast" style={{ width: "33%" }} />
          <i className="hm-bar-slow" style={{ width: "67%" }} />
        </div>
        <div className="hm-compare-sub">
          <span>vs Linear Scan: 6 checks to reach 31</span>
        </div>
      </div>
    </div>
  );
}
