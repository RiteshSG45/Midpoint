"use client";
import { useEffect, useRef, useState } from "react";
import { cases, runCode, starter, type RunResult } from "../lib/codeLab";
export function CodeLab({
  onSourceChange,
}: {
  onSourceChange?: (source: string) => void;
} = {}) {
  const [open, setOpen] = useState(false),
    [source, setSource] = useState(starter),
    [result, setResult] = useState<RunResult | null>(null),
    [running, setRunning] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );
  async function check() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setRunning(true);
    setResult(null);
    try {
      const outcome = await runCode(source, controller.signal);
      if (active.current === controller) setResult(outcome);
    } catch {
      if (active.current === controller)
        setResult({
          error: "Unable to start the code runner in this browser.",
        });
    } finally {
      if (active.current === controller) {
        active.current = null;
        setRunning(false);
      }
    }
  }
  return (
    <div className="code-lab">
      <button
        type="button"
        className="lab-toggle"
        aria-expanded={open}
        aria-controls="code-workspace"
        onClick={() => setOpen(!open)}
      >
        <span>JavaScript code lab</span>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <div hidden={!open} id="code-workspace">
        <p>
          Implement <code>binarySearch(arr, target)</code>. Return the
          zero-based index, or −1 when the target is absent.
        </p>
        <label htmlFor="implementation">Your implementation</label>
        <textarea
          id="implementation"
          value={source}
          spellCheck={false}
          autoCapitalize="off"
          maxLength={16000}
          disabled={running}
          onChange={(e) => {
            setSource(e.target.value);
            onSourceChange?.(e.target.value);
            setResult(null);
          }}
        />
        <div className="lab-actions">
          <button
            type="button"
            className="primary"
            disabled={running || !source.trim()}
            onClick={check}
          >
            {running ? "Running…" : "Run six tests"}
          </button>
          {running && (
            <button
              type="button"
              className="reset"
              onClick={() => active.current?.abort()}
            >
              Stop
            </button>
          )}
        </div>
        <div role="status">
          {result &&
            ("error" in result ? (
              <p className="lab-error">{result.error}</p>
            ) : (
              <p>
                {result.actual.filter((v, i) => v === cases[i].expected).length}{" "}
                of {cases.length} tests passed.
              </p>
            ))}
        </div>
        {result && "actual" in result && (
          <ol className="case-results">
            {cases.map((c, i) => (
              <li key={c.name}>
                <span
                  className={result.actual[i] === c.expected ? "mint" : "amber"}
                >
                  {result.actual[i] === c.expected ? "Pass" : "Fail"}
                </span>
                <div>
                  <b>{c.name}</b>
                  <small>
                    [{c.arr.join(", ")}] · target {c.target}
                  </small>
                  <small>
                    Expected {c.expected} · returned {result.actual[i]}
                  </small>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
