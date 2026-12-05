"use client";
import Link from "next/link";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { trace } from "../../lib/card";
import {
  analyzeProblemStatement,
  PROBLEM_LIBRARY,
  type LanguageId,
  type LibraryProblem,
  type ProblemAnalysis,
  type TrackId,
} from "../../lib/analyzer";
import { RangeSketch, type Sketch } from "../RangeSketch";
import { SearchSignal } from "../SearchSignal";
import { CodeLab } from "../CodeLab";
import { TracePlayer } from "../TracePlayer";
import { AiChat } from "../AiChat";
import { Mark } from "../Mark";
import type { ChatMode, RequestKind } from "../../lib/aiCoach";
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

const BINARY_SEARCH_STATEMENT =
  "Given a 0-indexed sorted array of distinct integers [3, 8, 12, 17, 23, 31, 38, 42, 56] and a target integer 31, find the index where 31 is located in O(log n) time and O(1) auxiliary space, or return -1 if it is absent.";

const TRACK_FILTERS: { id: "all" | TrackId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "cpp", label: "C / C++" },
  { id: "dsa", label: "DSA" },
];

const LANGUAGE_CHIPS: { id: LanguageId; label: string }[] = [
  { id: "general", label: "Auto" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "cpp", label: "C / C++" },
  { id: "javascript", label: "JavaScript" },
];

export default function LabPage() {
  // Sidebar navigation: primary Binary Search Studio OR any multi-language Problem Analyzer item
  const [activeView, setActiveView] = useState<"binary-search" | "analyzer">(
    "binary-search",
  );
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>("custom");
  const [trackFilter, setTrackFilter] = useState<"all" | TrackId>("all");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [kbdHelpOpen, setKbdHelpOpen] = useState(false);
  const [srAnnouncement, setSrAnnouncement] = useState("");
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const kbdButtonRef = useRef<HTMLButtonElement>(null);
  const kbdCloseRef = useRef<HTMLButtonElement>(null);

  // Problem Analyzer state (for Python / Java / C++ / Custom statements)
  const [problemStatement, setProblemStatement] = useState(
    PROBLEM_LIBRARY[0].statement,
  );
  const [preferredLang, setPreferredLang] = useState<LanguageId>("general");
  const [analysis, setAnalysis] = useState<ProblemAnalysis>(() =>
    analyzeProblemStatement(PROBLEM_LIBRARY[0].statement, "python"),
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzedModel, setAnalyzedModel] = useState<string>("Midpoint AI");
  const [analyzeErr, setAnalyzeErr] = useState("");
  const [hintsUnlocked, setHintsUnlocked] = useState(1);
  const [attemptText, setAttemptText] = useState("");
  const [quickPrompt, setQuickPrompt] = useState<{
    id: number;
    text: string;
    kind?: RequestKind;
    mode?: ChatMode;
  } | null>(null);

  // Primary Binary Search Studio state
  const [tutorTab, setTutorTab] = useState<"ai" | "socratic">("ai");
  const [bsHintsUnlocked, setBsHintsUnlocked] = useState(1);
  const [bsAnalysis] = useState<ProblemAnalysis>(() =>
    analyzeProblemStatement(BINARY_SEARCH_STATEMENT, "javascript"),
  );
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
  const [checked, setChecked] = useState<string[]>([]);
  const [sketch, setSketch] = useState<Sketch>({
    Low: null,
    Mid: null,
    High: null,
  });
  const [codeDraft, setCodeDraft] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const track = params.get("track");
    if (
      track === "python" ||
      track === "java" ||
      track === "cpp" ||
      track === "dsa"
    ) {
      const first = PROBLEM_LIBRARY.find((item) => item.track === track);
      if (first) {
        setTrackFilter(track);
        setActiveView("analyzer");
        setSelectedLibraryId(first.id);
        setProblemStatement(first.statement);
        setPreferredLang(first.language);
        setAnalysis(analyzeProblemStatement(first.statement, first.language));
        setHintsUnlocked(1);
      }
    } else if (track === "custom") {
      setActiveView("analyzer");
      setSelectedLibraryId("custom");
      setProblemStatement("");
      setPreferredLang("general");
      setHintsUnlocked(0);
    }
  }, []);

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

  const openBinarySearchStudio = useCallback(() => {
    setActiveView("binary-search");
    setSidebarOpen(false);
    setSrAnnouncement("Switched to Binary Search Studio.");
  }, []);

  const openLibraryProblem = useCallback((item: LibraryProblem) => {
    setActiveView("analyzer");
    setSelectedLibraryId(item.id);
    setProblemStatement(item.statement);
    setPreferredLang(item.language);
    setAnalysis(analyzeProblemStatement(item.statement, item.language));
    setAnalyzedModel("Midpoint AI");
    setHintsUnlocked(1);
    setAnalyzeErr("");
    setAttemptText("");
    setSidebarOpen(false);
    setSrAnnouncement(`Opened ${item.label} in ${item.language}.`);
  }, []);

  const openTrackFirstProblem = useCallback(
    (track: TrackId) => {
      setTrackFilter(track);
      const first = PROBLEM_LIBRARY.find((item) => item.track === track);
      if (first) openLibraryProblem(first);
    },
    [openLibraryProblem],
  );

  const openCustomAnalyzer = useCallback(() => {
    setActiveView("analyzer");
    setSelectedLibraryId("custom");
    setProblemStatement("");
    setPreferredLang("general");
    setHintsUnlocked(0);
    setAnalyzeErr("");
    setAttemptText("");
    setSidebarOpen(false);
    setSrAnnouncement("Opened Custom Problem Analyzer.");
  }, []);

  useEffect(() => {
    if (kbdHelpOpen) {
      kbdCloseRef.current?.focus();
    }
  }, [kbdHelpOpen]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (kbdHelpOpen) {
          setKbdHelpOpen(false);
          requestAnimationFrame(() => kbdButtonRef.current?.focus());
          return;
        }
        if (sidebarOpen) {
          setSidebarOpen(false);
          requestAnimationFrame(() => mobileToggleRef.current?.focus());
          return;
        }
      }
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === "TEXTAREA" ||
          target.tagName === "INPUT" ||
          target.isContentEditable);
      if (inEditable || e.metaKey || e.ctrlKey) return;

      if (e.altKey && e.key === "1") {
        e.preventDefault();
        openBinarySearchStudio();
      } else if (e.altKey && e.key === "2") {
        e.preventDefault();
        openTrackFirstProblem("python");
      } else if (e.altKey && e.key === "3") {
        e.preventDefault();
        openTrackFirstProblem("java");
      } else if (e.altKey && e.key === "4") {
        e.preventDefault();
        openTrackFirstProblem("cpp");
      } else if (e.altKey && e.key === "5") {
        e.preventDefault();
        openCustomAnalyzer();
      } else if (e.altKey && (e.key === "/" || e.key === "?")) {
        e.preventDefault();
        setKbdHelpOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    kbdHelpOpen,
    sidebarOpen,
    openBinarySearchStudio,
    openTrackFirstProblem,
    openCustomAnalyzer,
  ]);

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
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemStatement: text,
          language: preferredLang === "general" ? undefined : preferredLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to analyze problem.");
      setAnalysis(data.analysis);
      setAnalyzedModel(data.model || "Midpoint AI · Gemini");
      setHintsUnlocked(1);
    } catch (e) {
      setAnalyzeErr(
        e instanceof Error ? e.message : "Failed to analyze problem.",
      );
    } finally {
      setAnalyzing(false);
    }
  }

  function resetBinarySearch() {
    epoch.current++;
    setRunVersion((v) => v + 1);
    setChecked([]);
    setMode("text");
    setBook(newNotebook());
    setSubmittedBook(null);
    setSketch({ Low: null, Mid: null, High: null });
    setCodeDraft("");
    setBsHintsUnlocked(1);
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

  const visibleProblems = useMemo(
    () =>
      trackFilter === "all"
        ? PROBLEM_LIBRARY
        : PROBLEM_LIBRARY.filter((item) => item.track === trackFilter),
    [trackFilter],
  );

  const analyzerSummaryText = useMemo(
    () =>
      activeView === "binary-search"
        ? `Title: ${bsAnalysis.title}\nPattern: ${bsAnalysis.pattern}\nSummary: ${bsAnalysis.summary}`
        : `Title: ${analysis.title}\nPattern: ${analysis.pattern} (${analysis.language})\nSummary: ${analysis.summary}\nHints unlocked: ${hintsUnlocked}/3`,
    [activeView, bsAnalysis, analysis, hintsUnlocked],
  );

  const bsWorkspace = useMemo(
    () => ({
      pointers: sketch,
      notebook: book,
      socraticTurns: turns,
      hintsUsed: hints,
      done,
      codeLabSource: codeDraft || undefined,
    }),
    [sketch, book, turns, hints, done, codeDraft],
  );

  const activeSidebarItem = useMemo(
    () => PROBLEM_LIBRARY.find((item) => item.id === selectedLibraryId) ?? null,
    [selectedLibraryId],
  );

  const showAnalyzedDeck =
    activeView === "analyzer" &&
    (selectedLibraryId !== "custom" ||
      (problemStatement.trim().length >= 10 && hintsUnlocked > 0));

  return (
    <>
      <div role="status" aria-live="polite" className="sr-only">
        {srAnnouncement}
      </div>
      <nav className="skip-links" aria-label="Skip links">
        <a href="#main-content" className="skip-link">
          Skip to workspace showcase
        </a>
        <a href="#tracks-sidebar" className="skip-link">
          Skip to problem tracks sidebar
        </a>
        <a
          href={activeView === "binary-search" ? "#practice" : "#analyzer"}
          className="skip-link"
        >
          Skip to{" "}
          {activeView === "binary-search"
            ? "Range Sketch"
            : "Problem Statement"}
        </a>
        <a href="#tutor" className="skip-link">
          Skip to AI Hint Coach
        </a>
      </nav>
      <header>
        <div className="header-inner">
          <Link href="/" className="brand">
            <Mark />
            Midpoint
          </Link>
          <nav className="workspace-nav" aria-label="Workspace navigation">
            <Link href="/">Home</Link>
            <button
              type="button"
              aria-current={
                activeView === "binary-search" ? "page" : undefined
              }
              className={activeView === "binary-search" ? "is-active-nav" : ""}
              onClick={openBinarySearchStudio}
            >
              Binary Search
            </button>
            <button
              type="button"
              aria-pressed={
                activeView === "analyzer" &&
                activeSidebarItem?.track === "python"
              }
              className={
                activeView === "analyzer" &&
                activeSidebarItem?.track === "python"
                  ? "is-active-nav"
                  : ""
              }
              onClick={() => openTrackFirstProblem("python")}
            >
              Python
            </button>
            <button
              type="button"
              aria-pressed={
                activeView === "analyzer" &&
                activeSidebarItem?.track === "java"
              }
              className={
                activeView === "analyzer" &&
                activeSidebarItem?.track === "java"
                  ? "is-active-nav"
                  : ""
              }
              onClick={() => openTrackFirstProblem("java")}
            >
              Java
            </button>
            <button
              type="button"
              aria-pressed={
                activeView === "analyzer" &&
                activeSidebarItem?.track === "cpp"
              }
              className={
                activeView === "analyzer" &&
                activeSidebarItem?.track === "cpp"
                  ? "is-active-nav"
                  : ""
              }
              onClick={() => openTrackFirstProblem("cpp")}
            >
              C / C++
            </button>
            <button
              type="button"
              aria-pressed={
                activeView === "analyzer" && selectedLibraryId === "custom"
              }
              className={
                activeView === "analyzer" && selectedLibraryId === "custom"
                  ? "is-active-nav"
                  : ""
              }
              onClick={openCustomAnalyzer}
            >
              Custom
            </button>
          </nav>
          <button
            ref={mobileToggleRef}
            type="button"
            className="sidebar-mobile-toggle"
            aria-expanded={sidebarOpen}
            aria-controls="tracks-sidebar"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            {sidebarOpen ? "Close" : "Tracks"}
          </button>
          <button
            ref={kbdButtonRef}
            type="button"
            className="nav-kbd-btn"
            aria-label="Keyboard and navigation shortcuts"
            title="Keyboard shortcuts (Alt + /)"
            onClick={() => setKbdHelpOpen(true)}
          >
            Shortcuts
          </button>
          <button
            type="button"
            className="reset"
            onClick={
              activeView === "binary-search"
                ? resetBinarySearch
                : openCustomAnalyzer
            }
          >
            {activeView === "binary-search" ? "↻ New Run" : "＋ Custom"}
          </button>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="studio-shell">
        {/* LEFT SIDEBAR */}
        <aside
          id="tracks-sidebar"
          className={"studio-sidebar " + (sidebarOpen ? "is-open" : "")}
          aria-label="Problem tracks and Binary Search studio"
        >
          <div className="sidebar-group">
            <span className="sidebar-kicker">PRIMARY FOCUS</span>
            <button
              type="button"
              aria-current={activeView === "binary-search" ? "true" : undefined}
              className={
                "sidebar-hero-item " +
                (activeView === "binary-search" ? "is-active" : "")
              }
              onClick={openBinarySearchStudio}
            >
              <div className="sidebar-item-top">
                <span className="sidebar-live-dot" aria-hidden="true" />
                <strong>Binary Search Studio</strong>
                <small>Core</small>
              </div>
              <p>
                Interactive array pointer sketch, trace notebook, 3-turn
                verification &amp; JS Code Lab.
              </p>
            </button>
          </div>

          <div className="sidebar-group">
            <div className="sidebar-group-head">
              <span className="sidebar-kicker">OTHER PROBLEM STATEMENTS</span>
              <button
                type="button"
                className={
                  "sidebar-custom-btn " +
                  (activeView === "analyzer" && selectedLibraryId === "custom"
                    ? "is-active"
                    : "")
                }
                onClick={openCustomAnalyzer}
              >
                + Custom
              </button>
            </div>

            <div
              className="track-pills"
              role="group"
              aria-label="Filter problems by language"
            >
              {TRACK_FILTERS.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  aria-pressed={trackFilter === tf.id}
                  onClick={() => setTrackFilter(tf.id)}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="sidebar-list">
              {visibleProblems.map((item) => {
                const isSelected =
                  activeView === "analyzer" && selectedLibraryId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isSelected ? "true" : undefined}
                    className={
                      "sidebar-item " + (isSelected ? "is-active" : "")
                    }
                    onClick={() => openLibraryProblem(item)}
                  >
                    <strong>{item.label}</strong>
                    <small>{item.tag}</small>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* RIGHT CONTENT SHOWCASE */}
        <section
          className="studio-showcase"
          key={
            activeView === "binary-search"
              ? "view-bs"
              : `view-analyzer-${selectedLibraryId}`
          }
          aria-label="Active workspace showcase"
        >
          <nav
            className="studio-breadcrumbs"
            aria-label="Breadcrumb and quick section jump"
          >
            <ol className="breadcrumb-list">
              <li>
                <Link href="/">Home</Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <button
                  type="button"
                  onClick={openBinarySearchStudio}
                  className="breadcrumb-link"
                >
                  Studio
                </button>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="location">
                {activeView === "binary-search"
                  ? "Binary Search Studio"
                  : activeSidebarItem
                    ? activeSidebarItem.label
                    : "Custom Problem Analyzer"}
              </li>
            </ol>
            <div className="quick-jump-pills" role="group" aria-label="Jump to section">
              {activeView === "binary-search" ? (
                <>
                  <a href="#practice">Range Sketch</a>
                  <a href="#tutor">AI Hint Coach</a>
                  <a href="#tracks-sidebar">All Tracks</a>
                </>
              ) : (
                <>
                  <a href="#analyzer">Problem Input</a>
                  <a href="#tutor">AI Hint Coach</a>
                  <button
                    type="button"
                    onClick={openBinarySearchStudio}
                  >
                    Binary Search
                  </button>
                </>
              )}
            </div>
          </nav>
          {activeView === "binary-search" ? (
            <>
              <section className="lab-bar lab-bar-showcase">
                <div className="lab-bar-title">
                  <span className="eyebrow">
                    <span className="dot" /> Primary Focus · Binary Search
                  </span>
                  <div className="lab-heading-row">
                    <h1>
                      Binary <em>Search</em> Studio
                    </h1>
                    <span className="target-ticket">
                      TARGET <b>31</b>
                    </span>
                  </div>
                </div>
                <div className="showcase-signal-wrap">
                  <SearchSignal />
                </div>
                <div className="meter lab-meter">
                  <span>
                    Turns <b>{turns} / 3</b>
                    <em>
                      {[1, 2, 3].map((i) => (
                        <i className={turns >= i ? "on" : ""} key={i} />
                      ))}
                    </em>
                  </span>
                  <span>
                    Hints <b>{hints} / 2</b>
                  </span>
                  <span>
                    Clarification{" "}
                    <b>
                      {state?.clarificationUsed
                        ? "Used"
                        : turns || done
                          ? "Closed"
                          : "Ready"}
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
                    <span className="array-spec">0-indexed · length 9</span>
                  </div>
                  <h2>Locate 31 in the sorted array</h2>
                  <p>
                    Place <strong>Low</strong>, <strong>Mid</strong>, and{" "}
                    <strong>High</strong> pointers to map each bisection step
                    before recording or asking Midpoint AI for a hint.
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
                    <summary>Concept reference</summary>
                    <p>
                      Start with low = 0 and high = 8. While low ≤ high, compute
                      mid = floor((low + high) / 2). If arr[mid] &lt; target,
                      set low = mid + 1; if arr[mid] &gt; target, set high =
                      mid − 1.
                    </p>
                    <p>
                      Each comparison halves the remaining range — O(log n) time
                      and O(1) iterative space.
                    </p>
                  </details>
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
                            ? "Midpoint AI · Gemini"
                            : "3-Turn Evaluation"}
                        </div>
                        <h2>
                          {tutorTab === "ai"
                            ? "AI Hint Coach"
                            : "Graded Practice"}
                        </h2>
                      </div>
                    </div>
                    <div
                      className="studio-tabs"
                      role="tablist"
                      aria-label="Tutor mode"
                      onKeyDown={(e) => {
                        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                          setTutorTab((t) =>
                            t === "ai" ? "socratic" : "ai",
                          );
                        }
                      }}
                    >
                      <button
                        id="studio-tab-ai"
                        type="button"
                        role="tab"
                        aria-selected={tutorTab === "ai"}
                        aria-controls="studio-panel-ai"
                        onClick={() => setTutorTab("ai")}
                      >
                        <span aria-hidden="true">✦</span> AI Hints
                      </button>
                      <button
                        id="studio-tab-socratic"
                        type="button"
                        role="tab"
                        aria-selected={tutorTab === "socratic"}
                        aria-controls="studio-panel-socratic"
                        onClick={() => setTutorTab("socratic")}
                      >
                        Graded <small>{turns}/3</small>
                      </button>
                    </div>
                  </div>

                  <div
                    id="studio-panel-ai"
                    role="tabpanel"
                    aria-labelledby="studio-tab-ai"
                    hidden={tutorTab !== "ai"}
                    className={
                      "tab-pane " + (tutorTab === "ai" ? "is-active" : "")
                    }
                  >
                    <AiChat
                      problemStatement={BINARY_SEARCH_STATEMENT}
                      problemTitle="Binary Search (Target 31)"
                      language="javascript"
                      analysisSummary={analyzerSummaryText}
                      hintsUnlocked={bsHintsUnlocked}
                      workspace={bsWorkspace}
                    />
                  </div>

                  <div
                    id="studio-panel-socratic"
                    role="tabpanel"
                    aria-labelledby="studio-tab-socratic"
                    hidden={tutorTab !== "socratic"}
                    className={
                      "tab-pane " +
                      (tutorTab === "socratic" ? "is-active" : "")
                    }
                  >
                    <div
                      className="feed"
                      ref={feed}
                      role="log"
                      aria-live="polite"
                    >
                      <div className="bubble">
                        <label>Midpoint</label>
                        <p>
                          How would you find <strong>31</strong> in{" "}
                          <code>[3, 8, 12, 17, 23, 31, 38, 42, 56]</code>? Talk
                          me through your search, one decision at a time.
                        </p>
                      </div>
                      {state?.messages.map((m, i) => (
                        <div className={"bubble " + m.role} key={i}>
                          <label>{m.badge}</label>
                          {m.personalized && (
                            <small className="gemini-tag">Midpoint AI</small>
                          )}
                          {m.role === "tutor" &&
                            fallbackTurns.includes(Math.floor(i / 2) + 1) && (
                              <small className="fallback-tag">
                                Local mode
                              </small>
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
                        Local deterministic verification active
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
                      <button
                        disabled={done || busy}
                        onClick={() => send(true)}
                      >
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
                  <section
                    className="panel assessment"
                    aria-label="Run assessment"
                  >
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
                            All bounds, middle indices, values and final results
                            match the reference.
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
                    <button
                      type="button"
                      className="primary full"
                      onClick={resetBinarySearch}
                    >
                      Start New Run ↻
                    </button>
                  </section>
                )}
              </div>
            </>
          ) : (
            <>
              <section className="lab-bar lab-bar-showcase">
                <div className="lab-bar-title">
                  <span className="eyebrow">
                    <span className="dot" /> Multi-Language AI Problem Analyzer
                  </span>
                  <div className="lab-heading-row">
                    <h1>
                      {showAnalyzedDeck
                        ? analysis.title
                        : "Custom Problem Analyzer"}
                    </h1>
                    <span className="target-ticket">
                      {showAnalyzedDeck ? analysis.pattern : "HINTS ONLY"}
                    </span>
                  </div>
                </div>
                <div className="showcase-signal-wrap">
                  <SearchSignal />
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
                  {showAnalyzedDeck && (
                    <span>
                      Language{" "}
                      <b className="lang-cap">{analysis.language}</b>
                    </span>
                  )}
                  <span>
                    Policy <b>No Spoilers</b>
                  </span>
                </div>
              </section>

              <div className="work-column">
                <section id="analyzer" className="panel practice analyzer-panel">
                  <div className="panel-heading">
                    <div className="eyebrow">Problem statement</div>
                    <div
                      className="lang-chips"
                      role="group"
                      aria-label="Language focus"
                    >
                      {LANGUAGE_CHIPS.map((lc) => (
                        <button
                          key={lc.id}
                          type="button"
                          aria-pressed={preferredLang === lc.id}
                          onClick={() => setPreferredLang(lc.id)}
                        >
                          {lc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    id="problem-statement"
                    aria-label="Problem statement"
                    className="problem-input"
                    rows={4}
                    maxLength={8000}
                    value={problemStatement}
                    placeholder="Paste any Python, Java, C/C++, JavaScript, SQL, or DSA problem statement here…"
                    onChange={(e) => setProblemStatement(e.target.value)}
                  />

                  <div className="analyzer-actions">
                    <button
                      type="button"
                      className="primary"
                      disabled={
                        analyzing || problemStatement.trim().length < 10
                      }
                      onClick={() => analyzeProblem()}
                    >
                      {analyzing
                        ? "Generating Gemini Hints…"
                        : "Analyze with Gemini Hints ✦"}
                    </button>
                    {showAnalyzedDeck && (
                      <span className="analyzed-badge">
                        Engine: <b>{analyzedModel}</b>
                      </span>
                    )}
                    <button
                      type="button"
                      className="ai-clear"
                      onClick={openBinarySearchStudio}
                    >
                      ← Binary Search
                    </button>
                  </div>

                  {analyzeErr && (
                    <div role="alert" className="warn analyzer-warn">
                      {analyzeErr}
                    </div>
                  )}

                  {showAnalyzedDeck ? (
                    <div
                      className="analysis-deck"
                      key={`${analysis.title}-${analysis.language}`}
                    >
                      <p className="analysis-summary">{analysis.summary}</p>
                      <div className="lang-tip-box">
                        <strong>Language Guardrail</strong>
                        <span>
                          {analysis.languageTip
                            .split(/(`[^`]+`)/g)
                            .map((part, idx) =>
                              part.startsWith("`") && part.endsWith("`") ? (
                                <code key={idx}>{part.slice(1, -1)}</code>
                              ) : (
                                part
                              ),
                            )}
                        </span>
                      </div>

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
                                "hint-card " +
                                (unlocked ? "is-open" : "is-locked")
                              }
                            >
                              <div className="hint-card-top">
                                <span className="hint-badge">
                                  Hint 0{hint.level}
                                </span>
                                <strong>{hint.label}</strong>
                                {unlocked ? (
                                  <button
                                    type="button"
                                    className="hint-discuss-btn"
                                    onClick={() =>
                                      setQuickPrompt({
                                        id: Date.now(),
                                        kind: "hint",
                                        text: `Explain Hint 0${hint.level} ("${hint.label}") in more detail for this problem without revealing full solution code.`,
                                      })
                                    }
                                  >
                                    Ask AI ✦
                                  </button>
                                ) : (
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
                            {analysis.constraints.length +
                              analysis.edgeCases.length}
                          </small>
                        </summary>
                        <div className="analysis-lists">
                          <div>
                            <h3>Constraints</h3>
                            <ul>
                              {analysis.constraints.map((c) => (
                                <li key={c}>{c}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3>Edge Cases</h3>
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
                      Paste any problem statement above, choose a language focus
                      (Python, Java, C / C++, or Auto), and click{" "}
                      <strong>Analyze with Gemini Hints ✦</strong>.
                    </div>
                  )}

                  <details>
                    <summary>
                      Your Attempt / Code Draft{" "}
                      <small>
                        {attemptText.trim() ? "Draft attached" : "Optional"}
                      </small>
                    </summary>
                    <textarea
                      id="attempt-draft"
                      aria-label="Your attempt or code draft"
                      className="attempt-input"
                      rows={4}
                      maxLength={6000}
                      value={attemptText}
                      placeholder="Write your Python, Java, C++, or pseudocode attempt here so the Hint Coach can inspect it for bugs…"
                      onChange={(e) => setAttemptText(e.target.value)}
                    />
                  </details>
                </section>

                <section id="tutor" className="panel studio">
                  <div className="studiohead">
                    <div className="studiohead-brand">
                      <div className="avatar">
                        <Mark small />
                      </div>
                      <div>
                        <div className="eyebrow">
                          Midpoint AI · Gemini Hint Engine
                        </div>
                        <h2>AI Hint Coach</h2>
                      </div>
                    </div>
                    <span className="hints-only-pill">Gemini · Hints Only</span>
                  </div>
                  <AiChat
                    problemStatement={problemStatement}
                    problemTitle={
                      showAnalyzedDeck ? analysis.title : "Custom Problem"
                    }
                    language={
                      preferredLang === "general"
                        ? analysis.language
                        : preferredLang
                    }
                    analysisSummary={analyzerSummaryText}
                    hintsUnlocked={hintsUnlocked}
                    workspace={{ attempt: attemptText || undefined }}
                    quickPrompt={quickPrompt}
                  />
                </section>
              </div>
            </>
          )}
        </section>
      </main>

      {kbdHelpOpen && (
        <div
          className="kbd-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setKbdHelpOpen(false);
              requestAnimationFrame(() => kbdButtonRef.current?.focus());
            }
          }}
        >
          <div
            className="kbd-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="kbd-dialog-title"
          >
            <div className="kbd-dialog-head">
              <h2 id="kbd-dialog-title">Keyboard &amp; Navigation Shortcuts</h2>
              <button
                ref={kbdCloseRef}
                type="button"
                className="ai-clear"
                onClick={() => {
                  setKbdHelpOpen(false);
                  requestAnimationFrame(() => kbdButtonRef.current?.focus());
                }}
              >
                Close (Esc)
              </button>
            </div>
            <ul className="kbd-list">
              <li>
                <span>Open Binary Search Studio</span>
                <kbd>Alt + 1</kbd>
              </li>
              <li>
                <span>Jump to Python Track</span>
                <kbd>Alt + 2</kbd>
              </li>
              <li>
                <span>Jump to Java Track</span>
                <kbd>Alt + 3</kbd>
              </li>
              <li>
                <span>Jump to C / C++ Track</span>
                <kbd>Alt + 4</kbd>
              </li>
              <li>
                <span>Open Custom Problem Analyzer</span>
                <kbd>Alt + 5</kbd>
              </li>
              <li>
                <span>Switch Tabs inside Studio</span>
                <kbd>ArrowLeft / ArrowRight</kbd>
              </li>
              <li>
                <span>Jump via Skip Links</span>
                <kbd>Tab</kbd>
              </li>
              <li>
                <span>Toggle Shortcuts Dialog</span>
                <kbd>Alt + /</kbd>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
