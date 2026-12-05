"use client";
import { useEffect, useState } from "react";
import { card, trace } from "../lib/card";

const STEP_NOTES = [
  "arr[4] = 23 < 31 — discard left half, set low = 5",
  "arr[6] = 38 > 31 — discard right half, set high = 5",
  "arr[5] = 31 === 31 — target locked in 3 steps",
];

const TRACK_PREVIEWS = [
  {
    lang: "Python",
    pattern: "Binary Search",
    prompt: "Find target in a rotated sorted list in O(log n) time.",
    hint: "Use floor division `//` and check which half remains strictly sorted before discarding.",
  },
  {
    lang: "Java",
    pattern: "ArrayDeque Stack",
    prompt: "Validate nested '()[]{}' brackets in a single pass.",
    hint: "Push openers onto an `ArrayDeque`; verify the stack isn't empty before popping on a closer.",
  },
  {
    lang: "C / C++",
    pattern: "Two Pointers",
    prompt: "Find two vertical lines holding maximum water in O(n).",
    hint: "Always advance the shorter wall inward — keeping it can never yield a taller container.",
  },
];

export function HeroMotion() {
  const [tab, setTab] = useState<"bisection" | "tracks">("bisection");
  const [step, setStep] = useState(0);
  const [trackIdx, setTrackIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (tab === "bisection") {
        setStep((prev) => (prev + 1) % trace.length);
      } else {
        setTrackIdx((prev) => (prev + 1) % TRACK_PREVIEWS.length);
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [paused, tab]);

  const [low, high, mid, val] = trace[step];
  const n = card.array.length;
  const leftPct = (low / n) * 100;
  const widthPct = ((high - low + 1) / n) * 100;
  const midPct = ((mid + 0.5) / n) * 100;
  const found = val === card.target;
  const activeTrack = TRACK_PREVIEWS[trackIdx];

  return (
    <div
      className="hero-motion"
      data-paused={paused}
      aria-label="Interactive Binary Search & Hint Analyzer motion preview"
    >
      <div className="hm-top">
        <div
          className="hm-mode-switch"
          role="tablist"
          aria-label="Preview mode"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              setTab((t) => (t === "bisection" ? "tracks" : "bisection"));
            }
          }}
        >
          <button
            id="hm-tab-bisection"
            type="button"
            role="tab"
            aria-selected={tab === "bisection"}
            aria-controls="hm-panel-bisection"
            onClick={() => setTab("bisection")}
          >
            <span className="hm-pulse" aria-hidden="true" /> Binary Search
          </button>
          <button
            id="hm-tab-tracks"
            type="button"
            role="tab"
            aria-selected={tab === "tracks"}
            aria-controls="hm-panel-tracks"
            onClick={() => setTab("tracks")}
          >
            Python · Java · C++
          </button>
        </div>

        <div className="hm-controls">
          {tab === "bisection" ? (
            <div className="hm-steps" role="group" aria-label="Bisection step">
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
          ) : (
            <div className="hm-steps" role="group" aria-label="Language sample">
              {TRACK_PREVIEWS.map((item, idx) => (
                <button
                  key={item.lang}
                  type="button"
                  className={idx === trackIdx ? "is-active" : ""}
                  onClick={() => {
                    setPaused(true);
                    setTrackIdx(idx);
                  }}
                >
                  {item.lang === "C / C++" ? "C++" : item.lang.slice(0, 2)}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="hm-pause"
            aria-label={paused ? "Play animation" : "Pause animation"}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
        </div>
      </div>

      {tab === "bisection" ? (
        <div
          className="hm-stage-pane"
          key="bisection"
          id="hm-panel-bisection"
          role="tabpanel"
          aria-labelledby="hm-tab-bisection"
        >
          <div className="hm-svg-stage" aria-hidden="true">
            <svg viewBox="0 0 360 96" className="hm-svg">
              <defs>
                <linearGradient id="hm-beam" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4ef2c8" stopOpacity="0.2" />
                  <stop offset="50%" stopColor="#4ef2c8" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#9e93ff" stopOpacity="0.45" />
                </linearGradient>
                <radialGradient id="hm-halo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#4ef2c8" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#4ef2c8" stopOpacity="0" />
                </radialGradient>
              </defs>
              <g stroke="rgba(148,180,228,0.11)" strokeWidth="1">
                <line x1="0" y1="24" x2="360" y2="24" />
                <line x1="0" y1="48" x2="360" y2="48" />
                <line x1="0" y1="72" x2="360" y2="72" />
              </g>
              <circle
                cx={(midPct / 100) * 360}
                cy="48"
                r="46"
                fill="url(#hm-halo)"
                className="hm-svg-move"
              />
              <circle
                cx={(midPct / 100) * 360}
                cy="48"
                r="14"
                fill="none"
                stroke={found ? "#4ef2c8" : "#ffb27d"}
                strokeWidth="1.2"
                className="hm-svg-move hm-beacon-ring"
              />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="96"
                stroke="rgba(78, 242, 200, 0.25)"
                strokeWidth="1.5"
                className="hm-scan-sweep"
              />
              <path
                d={`M ${(leftPct / 100) * 360 + 8} 84 Q ${(midPct / 100) * 360} 12 ${((leftPct + widthPct) / 100) * 360 - 8} 84`}
                fill="none"
                stroke="url(#hm-beam)"
                strokeWidth="2"
                strokeDasharray="5 5"
                className="hm-arc"
              />
              <line
                x1={(midPct / 100) * 360}
                y1="12"
                x2={(midPct / 100) * 360}
                y2="90"
                stroke={found ? "#4ef2c8" : "#ffb27d"}
                strokeWidth="1.5"
                strokeDasharray="3 3"
                className="hm-svg-move"
              />
              <circle
                cx={(midPct / 100) * 360}
                cy="48"
                r="5.5"
                fill={found ? "#4ef2c8" : "#ffb27d"}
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
                    (isMid
                      ? found
                        ? "is-found"
                        : "is-mid"
                      : inRange
                        ? "is-in"
                        : "is-out")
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
            <i className="hm-bracket-dot" style={{ left: `${midPct}%` }} />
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

          <div className="hm-compare" aria-hidden="true">
            <div>
              <span>Search space narrowed</span>
              <b>
                {Math.round(((step + 1) / trace.length) * 100)}% bisected · Step 0
                {step + 1}
              </b>
            </div>
            <div className="hm-bars">
              <i
                className="hm-bar-fast"
                style={{ width: `${Math.round(((step + 1) / trace.length) * 100)}%` }}
              />
              <i className="hm-bar-slow" style={{ width: "100%" }} />
            </div>
          </div>
        </div>
      ) : (
        <div
          className="hm-track-preview hm-stage-pane"
          key={activeTrack.lang}
          id="hm-panel-tracks"
          role="tabpanel"
          aria-labelledby="hm-tab-tracks"
        >
          <div className="hm-problem-box">
            <div className="hm-problem-meta">
              <span>{activeTrack.lang.toUpperCase()} PROBLEM STATEMENT</span>
              <b>{activeTrack.pattern}</b>
            </div>
            <p>{activeTrack.prompt}</p>
          </div>
          <div className="hm-hint-row">
            <span className="hm-hint-lvl">Hint 01</span>
            <div>
              <strong>Midpoint AI Nudge</strong>
              <p>{activeTrack.hint}</p>
            </div>
          </div>
          <div className="hm-lock-footer">
            <span className="hm-lock-pill">Full solution locked</span>
            <small>Language-aware hints · Zero external APIs</small>
          </div>
        </div>
      )}
    </div>
  );
}
