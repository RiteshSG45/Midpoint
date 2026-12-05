"use client";
import { useEffect, useState } from "react";

const ANALYZER_DEMOS = [
  {
    title: "Binary Search (Target 31)",
    pattern: "Binary Search",
    difficulty: "Foundational",
    statement:
      "Find the index of 31 in sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56] in O(log n) time.",
    hints: [
      { level: "01", label: "Intuition", text: "Since the array is sorted, inspecting the midpoint lets you discard half at once." },
      { level: "02", label: "Core Move", text: "Compare arr[mid] with 31: if smaller, move low past mid; if larger, move high below mid." },
      { level: "03", label: "Boundary", text: "Loop while low <= high so the single-element interval [5..5] is still checked." },
    ],
  },
  {
    title: "Two Sum",
    pattern: "Hash Map Lookup",
    difficulty: "Foundational",
    statement:
      "Given nums and target, return two distinct indices whose values sum to target in < O(n^2).",
    hints: [
      { level: "01", label: "Intuition", text: "At each element x, you already know the exact partner value you need: target - x." },
      { level: "02", label: "Core Move", text: "Store previously seen values and their indices as you scan left to right." },
      { level: "03", label: "Boundary", text: "Check for the complement before inserting the current index so an element never pairs with itself." },
    ],
  },
  {
    title: "Longest Unique Substring",
    pattern: "Sliding Window",
    difficulty: "Intermediate",
    statement:
      "Find the length of the longest contiguous substring of s without repeating characters.",
    hints: [
      { level: "01", label: "Intuition", text: "Track a contiguous window [left..right] that expands whenever the next character is fresh." },
      { level: "02", label: "Core Move", text: "When a duplicate appears at right, advance left just past its previous occurrence." },
      { level: "03", label: "Boundary", text: "Never move left backwards when updating from older characters outside the current window." },
    ],
  },
];

export function HeroMotion() {
  const [idx, setIdx] = useState(0);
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
      setIdx((prev) => (prev + 1) % ANALYZER_DEMOS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [paused]);

  const active = ANALYZER_DEMOS[idx];

  return (
    <div
      className="hero-motion"
      data-paused={paused}
      aria-label="Animated AI Problem Analyzer preview"
    >
      <div className="hm-top">
        <div className="hm-title">
          <span className="hm-pulse" aria-hidden="true" />
          <span>AI PROBLEM ANALYZER</span>
        </div>
        <div className="hm-controls">
          <div className="hm-steps" role="group" aria-label="Sample problem">
            {ANALYZER_DEMOS.map((item, i) => (
              <button
                key={item.title}
                type="button"
                className={i === idx ? "is-active" : ""}
                onClick={() => {
                  setPaused(true);
                  setIdx(i);
                }}
              >
                0{i + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="hm-pause"
            aria-label={paused ? "Play preview" : "Pause preview"}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
        </div>
      </div>

      <div className="hm-problem-box">
        <div className="hm-problem-meta">
          <span>INPUT PROBLEM STATEMENT</span>
          <b>{active.pattern}</b>
        </div>
        <p>{active.statement}</p>
      </div>

      <div className="hm-hints-stack">
        {active.hints.map((h) => (
          <div className="hm-hint-row" key={h.level}>
            <span className="hm-hint-lvl">Hint {h.level}</span>
            <div>
              <strong>{h.label}</strong>
              <p>{h.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="hm-lock-footer">
        <span className="hm-lock-pill">Full solution locked</span>
        <small>User solves independently with progressive hints</small>
      </div>
    </div>
  );
}
