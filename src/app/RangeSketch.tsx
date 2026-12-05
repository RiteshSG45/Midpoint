"use client";
import { useEffect, useState } from "react";
import { card } from "../lib/card";

const pointers = ["Low", "Mid", "High"] as const;
type Pin = (typeof pointers)[number];
export type Sketch = Record<Pin, number | null>;
const empty: Sketch = { Low: null, Mid: null, High: null };

export function RangeSketch({
  disabled,
  room,
  onRecord,
  onChange,
}: {
  disabled: boolean;
  room: boolean;
  onRecord: (row: string[]) => void;
  onChange?: (sketch: Sketch) => void;
}) {
  const [history, setHistory] = useState<Sketch[]>([empty]);
  const [pin, setPin] = useState<Pin>("Low");
  const [notice, setNotice] = useState("");
  const current = history[history.length - 1];

  useEffect(() => {
    onChange?.(current);
  }, [current, onChange]);

  function place(i: number) {
    if (current[pin] !== i) {
      setHistory((h) => [...h.slice(-63), { ...current, [pin]: i }]);
    }
    const nextPin: Pin =
      pin === "Low" && current.Mid === null
        ? "Mid"
        : pin === "Mid" && current.High === null
          ? "High"
          : pin;
    setPin(nextPin);
    setNotice("");
  }

  function record() {
    const { Low, Mid, High } = current;
    if (Low === null || Mid === null || High === null || !room) return;
    onRecord([
      String(Low),
      String(High),
      String(Mid),
      String(card.array[Mid]),
    ]);
    setNotice("Comparison added to Trace Notebook.");
  }

  const hasRange =
    current.Low !== null &&
    current.High !== null &&
    current.Low <= current.High;
  const n = card.array.length;

  return (
    <div className="scratchpad">
      <div className="pad-controls">
        <fieldset disabled={disabled}>
          <legend>Active pointer</legend>
          {pointers.map((p) => (
            <button
              key={p}
              type="button"
              data-pin={p.toLowerCase()}
              aria-pressed={pin === p}
              onClick={() => {
                setPin(p);
                setNotice("");
              }}
            >
              {p}
              <b>{current[p] ?? "–"}</b>
            </button>
          ))}
        </fieldset>
        <button
          type="button"
          className="undo-pin"
          disabled={disabled || history.length < 2}
          onClick={() => {
            setHistory((h) => h.slice(0, -1));
            setNotice("");
          }}
        >
          ↶ Undo
        </button>
      </div>

      <p className="pad-help">
        Click any cell to place <strong>{pin.toLowerCase()}</strong>. Sketching
        uses 0 turns.
      </p>

      <div className="pin-array">
        {card.array.map((v, i) => {
          const tags = pointers.filter((p) => current[p] === i);
          const inside =
            current.Low !== null &&
            current.High !== null &&
            i >= current.Low &&
            i <= current.High;
          return (
            <button
              key={i}
              type="button"
              disabled={disabled}
              aria-label={`Place ${pin.toLowerCase()} at index ${i}, value ${v}`}
              aria-pressed={current[pin] === i}
              data-inside={inside}
              onClick={() => place(i)}
            >
              <strong>{v}</strong>
              <small>{i}</small>
              <span aria-hidden="true">
                {tags.map((p) => (
                  <em key={p} data-tag={p[0]}>
                    {p[0]}
                  </em>
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="sketch-track" aria-hidden="true">
        {hasRange && current.Low !== null && current.High !== null && (
          <i
            style={{
              left: `${(current.Low / n) * 100}%`,
              width: `${((current.High - current.Low + 1) / n) * 100}%`,
            }}
          />
        )}
        {current.Mid !== null && (
          <b style={{ left: `${((current.Mid + 0.5) / n) * 100}%` }} />
        )}
      </div>

      <div className="record-row">
        <button
          type="button"
          disabled={
            disabled || !room || pointers.some((p) => current[p] === null)
          }
          onClick={record}
        >
          ＋ Add to notebook
        </button>
        <small role="status">{notice || (!room ? "Notebook is full." : "")}</small>
      </div>
    </div>
  );
}
