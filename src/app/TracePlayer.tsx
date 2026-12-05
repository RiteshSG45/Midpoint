"use client";
import { useEffect, useState } from "react";
import { card, trace } from "../lib/card";
export function TracePlayer() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = trace.length - 1;
  function seek(next: number) {
    setPlaying(false);
    setStep(next);
  }
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === last) setPlaying(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [playing, step, last]);
  const [low, high, mid, val, decision] = trace[step];
  return (
    <div className="arraybox replay">
      <div className="arraytop">
        <label>Replay the comparisons</label>
        <span>Step {step + 1} / 3</span>
      </div>
      <div className="array">
        {card.array.map((v, i) => (
          <div
            className={
              i === mid ? "activeCell" : i < low || i > high ? "discarded" : ""
            }
            key={i}
          >
            <b>{v}</b>
            <small>{i}</small>
          </div>
        ))}
      </div>
      <div className="range-track" aria-hidden="true">
        <i
          style={{
            left: (low / card.array.length) * 100 + "%",
            right:
              ((card.array.length - high - 1) / card.array.length) * 100 + "%",
          }}
        />
        <b style={{ left: ((mid + 0.5) / card.array.length) * 100 + "%" }} />
      </div>
      <div className="pointer-strip" aria-label="Current pointers">
        <span>
          low <b>{low}</b>
        </span>
        <span>
          mid <b>{mid}</b>
        </span>
        <span>
          high <b>{high}</b>
        </span>
      </div>
      <label className="scrub">
        Comparison{" "}
        <input
          type="range"
          min="1"
          max={trace.length}
          value={step + 1}
          aria-valuetext={"Comparison " + (step + 1) + " of " + trace.length}
          onChange={(e) => seek(Number(e.target.value) - 1)}
        />
      </label>
      <p aria-live="polite">
        Inspect index {mid} (value {val}). {decision}.
      </p>
      <div className="framebuttons playback">
        <button
          type="button"
          className="play-control"
          onClick={() => {
            if (!playing && step === last) setStep(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "Ⅱ  Pause" : step === last ? "↻  Replay" : "▶  Play trace"}
        </button>
        <button type="button" disabled={!step} onClick={() => seek(step - 1)}>
          ← Previous
        </button>
        <button
          type="button"
          disabled={step === 2}
          onClick={() => seek(step + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
