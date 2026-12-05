"use client";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { trace } from "../../lib/card";
import { RangeSketch, type Sketch } from "../RangeSketch";
import { SearchSignal } from "../SearchSignal";
import { CodeLab } from "../CodeLab";
import { TracePlayer } from "../TracePlayer";
import { AiChat } from "../AiChat";
import { Mark } from "../Mark";
import { type State } from "../../lib/state";
import { TraceNotebook } from "../Notebook";
import {
  newNotebook,
  describeNotebook,
  notebookDifferences,
  type Notebook,
} from "../../lib/notebook";

const checklist = [
  "Set the initial low and high indices.",
  "Identify each middle index and its value.",
  "Explain how each comparison changes the bounds.",
  "Give the index where the target is found.",
  "Count the middle elements inspected.",
];

export default function LabPage() {
  const [state, setState] = useState<State | null>(null),
    [sig, setSig] = useState<string | null>(null),
    [value, edit] = useState(""),
    [busy, setBusy] = useState(false),
    [err, error] = useState(""),
    [fallback, setFallback] = useState(false);
  const [fallbackTurns, setFallbackTurns] = useState<number[]>([]);
  const [mode, setMode] = useState<"text" | "trace">("text");
  const [book, setBook] = useState(newNotebook);
  const [submittedBook, setSubmittedBook] = useState<Notebook | null>(null);
  const [runVersion, setRunVersion] = useState(0);
  const [checked, setChecked] = useState<string[]>([]);
  const [tutorTab, setTutorTab] = useState<"socratic" | "ai">("ai");
  const [aiHintsUsed, setAiHintsUsed] = useState(0);
  const [sketch, setSketch] = useState<Sketch>({
    Low: null,
    Mid: null,
    High: null,
  });
  const [codeDraft, setCodeDraft] = useState("");
  const emptyTail = book.rows.at(-1)?.every((cell) => cell === "");

  function recordRow(row: string[]) {
    setBook({
      ...book,
      rows: [...(emptyTail ? book.rows.slice(0, -1) : book.rows), row],
    });
    setMode("trace");
  }

  const assessment = useRef<HTMLHeadingElement>(null);
  const epoch = useRef(0),
    locked = useRef(false),
    feed = useRef<HTMLDivElement>(null),
    input = useRef<HTMLTextAreaElement>(null);
  const turns = state?.turnCount ?? 0,
    hints = state?.hintsUsed ?? 0,
    done = !!state?.isComplete;

  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [state, busy]);

  useEffect(() => {
    if (done) assessment.current?.focus();
  }, [done]);

  function reset() {
    epoch.current++;
    setRunVersion((v) => v + 1);
    setChecked([]);
    setMode("text");
    setBook(newNotebook());
    setSubmittedBook(null);
    setSketch({ Low: null, Mid: null, High: null });
    setCodeDraft("");
    setAiHintsUsed(0);
    locked.current = false;
    setState(null);
    setSig(null);
    edit("");
    setBusy(false);
    error("");
    setFallback(false);
    setFallbackTurns([]);
    requestAnimationFrame(() => input.current?.focus());
  }

  async function send(show = false) {
    if (locked.current || done) return;
    const id = epoch.current;
    locked.current = true;
    setBusy(true);
    error("");
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionState: state,
          signature: sig,
          userInput: mode === "trace" ? describeNotebook(book) : value,
          requestType: show ? "SHOW_SOLUTION" : "MESSAGE",
        }),
      });
      const data = await res.json();
      if (id !== epoch.current) return;
      if (!res.ok) throw Error(data.error || "Request failed");
      setState(data.updatedState);
      setSig(data.signature);
      setFallback(data.meta.usedFallback);
      if (data.meta.usedFallback)
        setFallbackTurns((previous) => [
          ...previous,
          data.updatedState.turnCount,
        ]);
      if (!show && mode === "trace") setSubmittedBook(book);
      if (mode === "text") edit("");
    } catch (e) {
      if (id === epoch.current)
        error(
          e instanceof Error ? e.message : "Connection interrupted. Try again.",
        );
    } finally {
      if (id === epoch.current) {
        locked.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <>
      <header>
        <div className="header-inner">
          <Link href="/" className="brand">
            <Mark />
            Midpoint
          </Link>
          <nav className="workspace-nav" aria-label="Workspace">
            <Link href="/">Home</Link>
            <a href="#practice">Practice</a>
            <a href="#tutor" onClick={() => setTutorTab("ai")}>
              AI Chat
            </a>
            <a href="#tutor" onClick={() => setTutorTab("socratic")}>
              Graded Tutor
            </a>
          </nav>
          <button className="reset" onClick={reset}>
            ↻ &nbsp; Start New Run
          </button>
        </div>
      </header>
      <main>
        <section className="instrument" aria-label="Binary search session">
          <div className="intro">
            <div>
              <div className="eyebrow">
                <span className="dot" /> Binary Search Lab · Gemini Coach
              </div>
              <h1>
                Binary <em>Search</em>
              </h1>
              <p>
                Sketch pointers on the array, ask Gemini AI any question about
                the problem, and verify your trace in three graded turns.
              </p>
            </div>
            <SearchSignal />
          </div>
          <div className="meter">
            <span>
              <i className="dot" /> {done ? "Run complete" : "Practice session"}
            </span>
            <span>
              Turns <b>{turns} / 3</b>
              <em>
                {[1, 2, 3].map((i) => (
                  <i className={turns >= i ? "on" : ""} key={i} />
                ))}
              </em>
            </span>
            <span>
              Graded Hints <b>{hints} / 2</b>
            </span>
            <span>
              AI Hints <b>{aiHintsUsed} / 2</b>
            </span>
            <span>
              Clarification{" "}
              <b>
                {state?.clarificationUsed
                  ? "Used"
                  : turns || done
                    ? "Closed"
                    : "Available"}
              </b>
            </span>
          </div>
        </section>

        <div className="work-column">
          <div className="mobile-ref">
            <b>Target 31</b>
            <span>[3, 8, 12, 17, 23, 31, 38, 42, 56]</span>
          </div>
          <section id="practice" className="panel practice">
            <div className="panel-heading">
              <div className="eyebrow">Range sketch</div>
              <span className="target-ticket">
                TARGET <b>31</b>
              </span>
            </div>
            <h2>Search the array</h2>
            <p>
              Locate <strong>31</strong> in this sorted array using binary
              search.
            </p>
            <RangeSketch
              key={runVersion}
              disabled={done || busy}
              room={Boolean(emptyTail) || book.rows.length < 9}
              onRecord={recordRow}
              onChange={setSketch}
            />
            <details>
              <summary>
                Explanation checklist{" "}
                <small>
                  {checked.length} / {checklist.length}
                </small>
              </summary>
              <div className="review-checks">
                {checklist.map((v) => (
                  <label key={v}>
                    <input
                      type="checkbox"
                      checked={checked.includes(v)}
                      onChange={() =>
                        setChecked((c) =>
                          c.includes(v)
                            ? c.filter((x) => x !== v)
                            : [...c, v],
                        )
                      }
                    />
                    {v}
                  </label>
                ))}
              </div>
            </details>
            <details>
              <summary>Concept card notes</summary>
              <p>
                The array is sorted in ascending order with distinct values.
                Start at its first and last indices. While low ≤ high, inspect
                floor((low + high) / 2). If the value is too small, set low =
                mid + 1. If too large, set high = mid − 1. Equality finds the
                target. If low exceeds high, the target is absent.
              </p>
              <p>
                Each comparison eliminates roughly half the range. Iterative
                search takes O(log n) time and O(1) auxiliary space.
              </p>
            </details>
          </section>

          <section id="tutor" className="panel studio">
            <div className="studiohead">
              <div className="avatar">
                <Mark small />
              </div>
              <div>
                <div className="eyebrow">
                  {tutorTab === "ai" ? "Gemini AI Coach" : "Socratic mode"}
                </div>
                <h2>
                  {tutorTab === "ai" ? "Midpoint AI Chat" : "Midpoint Tutor"}
                </h2>
              </div>
              <span className="live">
                <i className="dot" />
                {tutorTab === "ai"
                  ? "Gemini"
                  : done
                    ? "Complete"
                    : "In session"}
              </span>
            </div>
            <div className="studio-tabs" role="tablist" aria-label="Tutor mode">
              <button
                type="button"
                role="tab"
                aria-selected={tutorTab === "ai"}
                onClick={() => setTutorTab("ai")}
              >
                <span aria-hidden="true">✦</span> AI Chat <small>Gemini</small>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tutorTab === "socratic"}
                onClick={() => setTutorTab("socratic")}
              >
                Graded Practice <small>{turns}/3</small>
              </button>
            </div>
            <div hidden={tutorTab !== "ai"}>
              <AiChat
                workspace={{
                  pointers: sketch,
                  notebook: book,
                  socraticTurns: turns,
                  hintsUsed: hints,
                  done,
                  codeLabSource: codeDraft || undefined,
                }}
                aiHintsUsed={aiHintsUsed}
                onAiHintsChange={setAiHintsUsed}
                onSwitchToGraded={() => setTutorTab("socratic")}
              />
            </div>
            <div hidden={tutorTab !== "socratic"}>
              <div className="feed" ref={feed} role="log" aria-live="polite">
                <div className="bubble">
                  <label>Midpoint</label>
                  <p>
                    How would you find <strong>31</strong> in the practice
                    array? Talk me through your search, one decision at a time.
                  </p>
                </div>
                {state?.messages.map((m, i) => (
                  <div className={"bubble " + m.role} key={i}>
                    <label>{m.badge}</label>
                    {m.personalized && (
                      <small className="gemini-tag">Gemini</small>
                    )}
                    {m.role === "tutor" &&
                      fallbackTurns.includes(Math.floor(i / 2) + 1) && (
                        <small className="fallback-tag">Fallback mode</small>
                      )}
                    <p>{m.text}</p>
                  </div>
                ))}
                {busy && (
                  <p className="thinking" role="status">
                    <span aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    Reviewing your explanation…
                  </p>
                )}
              </div>
              {fallback && (
                <div className="warn">
                  Fallback Mode — AI provider temporarily unavailable
                </div>
              )}
              {err && (
                <div role="alert" className="warn">
                  {err}
                </div>
              )}
              <div className="dock">
                <div
                  className="composer-modes"
                  role="group"
                  aria-label="Response format"
                >
                  <button
                    aria-pressed={mode === "text"}
                    disabled={busy || done}
                    onClick={() => setMode("text")}
                  >
                    Written response
                  </button>
                  <button
                    aria-pressed={mode === "trace"}
                    disabled={busy || done}
                    onClick={() => setMode("trace")}
                  >
                    Trace notebook
                  </button>
                </div>
                {mode === "trace" ? (
                  <TraceNotebook
                    book={book}
                    change={setBook}
                    disabled={done || busy}
                  />
                ) : (
                  <>
                    <label htmlFor="explain">Your response</label>
                    <textarea
                      id="explain"
                      ref={input}
                      maxLength={4096}
                      value={value}
                      disabled={done || busy}
                      placeholder={
                        done
                          ? "This run is complete."
                          : "Explain your reasoning…"
                      }
                      onChange={(e) => edit(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          send();
                        }
                      }}
                    />
                  </>
                )}
                <div className="sendrow">
                  <small>
                    {mode === "trace"
                      ? "Send your table as one turn"
                      : "Shift + Enter for a new line"}
                  </small>
                  <button
                    disabled={done || busy}
                    className="primary"
                    onClick={() => send()}
                  >
                    Send <span>↗</span>
                  </button>
                </div>
              </div>
              <div className="solutionrow">
                <button disabled={done || busy} onClick={() => send(true)}>
                  Show Solution ↗
                </button>
                <small>Ends this run</small>
                <button
                  type="button"
                  className="ask-ai-link"
                  onClick={() => setTutorTab("ai")}
                >
                  Ask Gemini AI ✦
                </button>
              </div>
            </div>
          </section>

          {done && state && (
            <section className="panel assessment" aria-label="Run assessment">
              <div className="eyebrow">Run assessment</div>
              <h2
                ref={assessment}
                tabIndex={-1}
                className={
                  state.solutionRevealed ? "sky" : hints ? "amber" : "mint"
                }
              >
                {state.label}
              </h2>
              <p>{state.evidenceExplanation}</p>
              {state.review?.length > 0 && (
                <div className="ai-review">
                  <h3>Gemini reasoning review</h3>
                  {state.review.map((item) => (
                    <article key={item.checkpoint}>
                      <strong>{item.checkpoint}</strong>
                      <span
                        className={
                          item.status === "Demonstrated" ? "mint" : "amber"
                        }
                      >
                        {item.status}
                      </span>
                      <blockquote>{item.quote}</blockquote>
                      <p>{item.observation}</p>
                    </article>
                  ))}
                </div>
              )}
              <aside className="next-step">
                <h3>Recommended next step</h3>
                <p>{state.nextStep}</p>
              </aside>
              {submittedBook && (
                <div className="trace-review">
                  <h3>Your last submitted trace</h3>
                  {notebookDifferences(submittedBook).length ? (
                    <ul>
                      {notebookDifferences(submittedBook).map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>
                      All bounds, middle indices, values and final results match
                      the reference.
                    </p>
                  )}
                </div>
              )}
              {!state.solutionRevealed && (
                <details>
                  <summary>Replay the verified search</summary>
                  <TracePlayer />
                </details>
              )}
              {state.solutionRevealed && (
                <>
                  <h3>Worked solution</h3>
                  <TracePlayer />
                  <div className="tablewrap">
                    <table>
                      <thead>
                        <tr>
                          {[
                            "Step",
                            "Low",
                            "High",
                            "Mid",
                            "Value",
                            "Decision",
                          ].map((x) => (
                            <th key={x}>{x}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {trace.map((r, i) => (
                          <tr key={i}>
                            <td>{i + 1}</td>
                            {r.map((c, j) => (
                              <td key={j}>{c}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              <CodeLab key={runVersion} onSourceChange={setCodeDraft} />
              <button className="primary full" onClick={reset}>
                Start New Run ↻
              </button>
            </section>
          )}
        </div>
        <footer>
          <span>
            <Mark small /> Midpoint
          </span>
          <small>Teach, don’t tell.</small>
        </footer>
      </main>
    </>
  );
}
