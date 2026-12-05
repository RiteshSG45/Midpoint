"use client";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { trace } from "../../lib/card";
import { SAMPLE_PROBLEMS, type ProblemAnalysis } from "../../lib/analyzer";
import { RangeSketch, type Sketch } from "../RangeSketch";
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

export default function LabPage() {
  // AI Problem Analyzer state
  const [problemStatement, setProblemStatement] = useState(
    SAMPLE_PROBLEMS[0].statement,
  );
  const [analysis, setAnalysis] = useState<ProblemAnalysis | null>(null);
  const [analysisModel, setAnalysisModel] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeErr, setAnalyzeErr] = useState("");
  const [hintsUnlocked, setHintsUnlocked] = useState(0);
  const [attemptText, setAttemptText] = useState("");
  const [customKey, setCustomKey] = useState("");

  // Optional Binary Search Practice Lab state (for the built-in interactive exercise)
  const [tutorTab, setTutorTab] = useState<"ai" | "socratic">("ai");
  const [state, setState] = useState<State | null>(null);
  const [sig, setSig] = useState<string | null>(null);
  const [value, edit] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, error] = useState("");
  const [fallback, setFallback] = useState(false);
  const [fallbackTurns, setFallbackTurns] = useState<number[]>([]);
  const [mode, setMode] = useState<"text" | "trace">("text");
  const [book, setBook] = useState(newNotebook);
  const [submittedBook, setSubmittedBook] = useState<Notebook | null>(null);
  const [runVersion, setRunVersion] = useState(0);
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
  const epoch = useRef(0);
  const locked = useRef(false);
  const feed = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const turns = state?.turnCount ?? 0;
  const hints = state?.hintsUsed ?? 0;
  const done = !!state?.isComplete;

  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [state, busy]);

  useEffect(() => {
    if (done) assessment.current?.focus();
  }, [done]);

  async function analyzeProblem(statementOverride?: string) {
    const text = (statementOverride ?? problemStatement).trim();
    if (text.length < 10 || analyzing) {
      setAnalyzeErr(
        "Please enter at least 10 characters describing your problem statement.",
      );
      return;
    }
    setAnalyzing(true);
    setAnalyzeErr("");
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (customKey.trim()) headers["x-gemini-api-key"] = customKey.trim();

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({ problemStatement: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to analyze problem.");
      setAnalysis(data.analysis);
      setAnalysisModel(data.model ?? null);
      setHintsUnlocked(1);
    } catch (e) {
      setAnalyzeErr(
        e instanceof Error ? e.message : "Failed to analyze problem.",
      );
    } finally {
      setAnalyzing(false);
    }
  }

  function selectSample(statement: string) {
    setProblemStatement(statement);
    setAnalysis(null);
    setHintsUnlocked(0);
    setAnalyzeErr("");
  }

  function resetAll() {
    epoch.current++;
    setRunVersion((v) => v + 1);
    setMode("text");
    setBook(newNotebook());
    setSubmittedBook(null);
    setSketch({ Low: null, Mid: null, High: null });
    setCodeDraft("");
    setAttemptText("");
    setAnalysis(null);
    setAnalysisModel(null);
    setHintsUnlocked(0);
    setAnalyzeErr("");
    locked.current = false;
    setState(null);
    setSig(null);
    edit("");
    setBusy(false);
    error("");
    setFallback(false);
    setFallbackTurns([]);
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

  const analysisSummary = analysis
    ? `Title: ${analysis.title}\nPattern: ${analysis.pattern} (${analysis.difficulty})\nSummary: ${analysis.summary}\nConstraints: ${analysis.constraints.join("; ")}\nEdge cases: ${analysis.edgeCases.join("; ")}\nHints unlocked so far (${hintsUnlocked}/3): ${analysis.hints
        .slice(0, hintsUnlocked)
        .map((h) => `Hint ${h.level}: ${h.text}`)
        .join(" | ")}`
    : undefined;

  return (
    <>
      <header>
        <div className="header-inner">
          <Link href="/" className="brand">
            <Mark />
            Midpoint
          </Link>
          <nav className="workspace-nav" aria-label="Workspace">
            <Link href="/">Overview</Link>
            <a href="#analyzer">Problem Analyzer</a>
            <a href="#tutor" onClick={() => setTutorTab("ai")}>
              Hint Coach
            </a>
            <a href="#tutor" onClick={() => setTutorTab("socratic")}>
              Binary Search Lab
            </a>
          </nav>
          <button className="reset" onClick={resetAll}>
            ↻ &nbsp; New Problem
          </button>
        </div>
      </header>

      <main className="lab-main">
        <section className="lab-bar" aria-label="Analyzer telemetry">
          <div className="lab-bar-title">
            <span className="eyebrow">
              <span className="dot" /> AI Problem Analyzer
            </span>
            <div className="lab-heading-row">
              <h1>
                {analysis ? analysis.title : "Hint-First Studio"}
              </h1>
              <span className="target-ticket">
                {analysis ? analysis.pattern : "HINTS ONLY"}
              </span>
            </div>
          </div>
          <div className="meter lab-meter">
            <span>
              Hints Unlocked <b>{hintsUnlocked} / 3</b>
              <em>
                {[1, 2, 3].map((i) => (
                  <i className={hintsUnlocked >= i ? "on" : ""} key={i} />
                ))}
              </em>
            </span>
            <span>
              Policy <b>No Full Spoilers</b>
            </span>
            {analysis && (
              <span>
                Level <b>{analysis.difficulty}</b>
              </span>
            )}
          </div>
        </section>

        <div className="work-column">
          <section id="analyzer" className="panel practice analyzer-panel">
            <div className="panel-heading">
              <div className="eyebrow">Problem input</div>
              <span className="array-spec">
                {analysisModel ? `Analyzed · ${analysisModel}` : "Any DSA / Coding / Logic"}
              </span>
            </div>

            <div className="sample-pills" role="group" aria-label="Sample problems">
              {SAMPLE_PROBLEMS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className={
                    "sample-pill " +
                    (problemStatement.trim() === sample.statement.trim()
                      ? "is-selected"
                      : "")
                  }
                  onClick={() => selectSample(sample.statement)}
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <label htmlFor="problem-statement" className="analyzer-label">
              Paste or write your problem statement
            </label>
            <textarea
              id="problem-statement"
              className="problem-input"
              rows={4}
              maxLength={8000}
              value={problemStatement}
              placeholder="Paste any coding, algorithm, data structure, or logic problem statement here…"
              onChange={(e) => setProblemStatement(e.target.value)}
            />

            <div className="analyzer-actions">
              <button
                type="button"
                className="primary"
                disabled={analyzing || problemStatement.trim().length < 10}
                onClick={() => analyzeProblem()}
              >
                {analyzing ? "Analyzing Problem…" : "Analyze for Hints ✦"}
              </button>
              {analysis && (
                <span className="analyzed-badge">
                  Pattern: <b>{analysis.pattern}</b>
                </span>
              )}
            </div>

            {analyzeErr && (
              <div role="alert" className="warn analyzer-warn">
                {analyzeErr}
              </div>
            )}

            {analysis ? (
              <div className="analysis-deck">
                <p className="analysis-summary">{analysis.summary}</p>

                <div className="hint-deck">
                  <div className="hint-deck-head">
                    <span>Progressive Hint Deck</span>
                    {hintsUnlocked < 3 && (
                      <button
                        type="button"
                        className="unlock-hint-btn"
                        onClick={() =>
                          setHintsUnlocked((h) => Math.min(3, h + 1))
                        }
                      >
                        Reveal Hint {hintsUnlocked + 1} / 3 →
                      </button>
                    )}
                  </div>
                  {analysis.hints.map((hint) => {
                    const unlocked = hint.level <= hintsUnlocked;
                    return (
                      <article
                        key={hint.level}
                        className={
                          "hint-card " + (unlocked ? "is-open" : "is-locked")
                        }
                      >
                        <div className="hint-card-top">
                          <span className="hint-badge">Hint 0{hint.level}</span>
                          <strong>{hint.label}</strong>
                          {!unlocked && (
                            <button
                              type="button"
                              className="hint-reveal-inline"
                              onClick={() => setHintsUnlocked(hint.level)}
                            >
                              Unlock
                            </button>
                          )}
                        </div>
                        <p>
                          {unlocked
                            ? hint.text
                            : "Locked — try thinking from the previous hint first, or click Unlock when ready."}
                        </p>
                      </article>
                    );
                  })}
                </div>

                <details>
                  <summary>
                    Constraints &amp; Edge Cases{" "}
                    <small>
                      {analysis.constraints.length + analysis.edgeCases.length}
                    </small>
                  </summary>
                  <div className="analysis-lists">
                    <div>
                      <h4>Constraints &amp; Invariants</h4>
                      <ul>
                        {analysis.constraints.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4>Edge Cases to Test</h4>
                      <ul>
                        {analysis.edgeCases.map((e) => (
                          <li key={e}>{e}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </details>

                <details>
                  <summary>
                    Guiding Questions{" "}
                    <small>{analysis.guidingQuestions.length}</small>
                  </summary>
                  <ul className="guiding-list">
                    {analysis.guidingQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </details>
              </div>
            ) : (
              <div className="analysis-placeholder">
                Click <strong>Analyze for Hints ✦</strong> to extract the
                pattern, constraints, edge cases, and 3 progressive hints —
                with zero solution spoilers.
              </div>
            )}

            <details>
              <summary>
                Your Attempt / Scratchpad{" "}
                <small>{attemptText.trim() ? "Draft saved" : "Optional"}</small>
              </summary>
              <textarea
                className="attempt-input"
                rows={4}
                maxLength={6000}
                value={attemptText}
                placeholder="Write your idea, dry run, or partial code here so the AI Hint Coach can inspect it and guide you…"
                onChange={(e) => setAttemptText(e.target.value)}
              />
            </details>

            {problemStatement.includes("31") && (
              <details>
                <summary>Binary Search Visual Pointer Sketch</summary>
                <RangeSketch
                  key={runVersion}
                  disabled={done || busy}
                  room={Boolean(emptyTail) || book.rows.length < 9}
                  onRecord={recordRow}
                  onChange={setSketch}
                />
              </details>
            )}
          </section>

          <section id="tutor" className="panel studio">
            <div className="studiohead">
              <div className="studiohead-brand">
                <div className="avatar">
                  <Mark small />
                </div>
                <div>
                  <div className="eyebrow">
                    {tutorTab === "ai"
                      ? "Gemini Hint Coach"
                      : "Binary Search Check"}
                  </div>
                  <h2>
                    {tutorTab === "ai" ? "AI Hint Coach" : "Graded Practice"}
                  </h2>
                </div>
              </div>
              <div
                className="studio-tabs"
                role="tablist"
                aria-label="Tutor mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tutorTab === "ai"}
                  onClick={() => setTutorTab("ai")}
                >
                  <span aria-hidden="true">✦</span> AI Hints
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tutorTab === "socratic"}
                  onClick={() => setTutorTab("socratic")}
                >
                  BS Lab <small>{turns}/3</small>
                </button>
              </div>
            </div>

            <div hidden={tutorTab !== "ai"}>
              <AiChat
                problemStatement={problemStatement}
                problemTitle={analysis?.title}
                analysisSummary={analysisSummary}
                hintsUnlocked={hintsUnlocked}
                customKey={customKey}
                onCustomKeyChange={setCustomKey}
                workspace={{
                  attempt: attemptText || undefined,
                  pointers: sketch,
                  notebook: book,
                  socraticTurns: turns,
                  hintsUsed: hints,
                  done,
                  codeLabSource: codeDraft || undefined,
                }}
              />
            </div>

            <div hidden={tutorTab !== "socratic"}>
              <div className="feed" ref={feed} role="log" aria-live="polite">
                <div className="bubble">
                  <label>Midpoint</label>
                  <p>
                    How would you find <strong>31</strong> in{" "}
                    <code>[3, 8, 12, 17, 23, 31, 38, 42, 56]</code>? Talk me
                    through your search, one decision at a time.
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
                  Ask AI Hints ✦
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
              <button className="primary full" onClick={resetAll}>
                Start New Run ↻
              </button>
            </section>
          )}
        </div>
        <footer>
          <span>
            <Mark small /> Midpoint
          </span>
          <small>Hints that teach — never full spoilers.</small>
        </footer>
      </main>
    </>
  );
}
