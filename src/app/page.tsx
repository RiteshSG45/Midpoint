import Link from "next/link";
import { HeroMotion } from "./HeroMotion";
import { Mark } from "./Mark";

const WORKFLOW_STEPS = [
  {
    num: "01",
    tag: "Visual Sketch",
    title: "Place Low, Mid & High on the Array",
    detail:
      "Click directly on the 9-element sorted array to position pointers, see the active search window highlight, and log each comparison into your Trace Notebook with zero turn penalty.",
  },
  {
    num: "02",
    tag: "Gemini AI Chat",
    title: "Ask Any Question — Guide or Solve",
    detail:
      "Chat live with Midpoint AI powered by Gemini. Ask why floor((low + high) / 2) works, debug your live pointers, explore edge cases, or switch to Solve & explain for full traces and JS code.",
  },
  {
    num: "03",
    tag: "Graded Practice",
    title: "Prove Your Reasoning in 3 Turns",
    detail:
      "Submit prose or your Trace Notebook in Graded Practice. Midpoint evaluates your bounds, midpoint values, and inspection count, returning quoted evidence and targeted hints.",
  },
  {
    num: "04",
    tag: "Replay & Code Lab",
    title: "Watch the Trace & Run 6 Live JS Tests",
    detail:
      "Step through the animated comparison player, then write binarySearch(arr, target) in the sandboxed JavaScript Code Lab against empty, single-element, boundary, and absent-target cases.",
  },
];

const WHY_PILLARS = [
  {
    label: "THE PROBLEM",
    title: "Passive reading builds false confidence",
    body: "Staring at textbook pseudocode or copying an instant answer hides the hardest parts of binary search: why inclusive bounds require low <= high, why updates must be mid + 1 / mid - 1 to avoid infinite loops, and how each comparison halves the range.",
  },
  {
    label: "OUR APPROACH",
    title: "Tactile tracing + intelligent AI coaching",
    body: "Midpoint was created to turn algorithm practice into an active feedback loop. You manipulate pointers first, interrogate concepts freely with a domain-trained Gemini coach that sees your exact workspace, and verify your mental model against real test cases.",
  },
  {
    label: "ZERO FRICTION",
    title: "No accounts, no setup, instant studio",
    body: "Open the lab and start thinking immediately. Every run stays private in-session with deterministic state signing, transparent fallback safety, and sandboxed browser execution for your JavaScript code.",
  },
];

const CAPABILITIES = [
  {
    badge: "Live Context",
    title: "AI Sees Your Pointers & Table",
    text: "Every question you ask Gemini automatically includes your current Range Sketch indices, Trace Notebook rows, and Code Lab draft for pinpointed feedback.",
  },
  {
    badge: "Model Cascade",
    title: "Synced with Gemini Quota",
    text: "Streams from Gemini 4 Hydrogen with automatic failover to Flash-Lite models if rate limits spike, plus an optional personal API key slot.",
  },
  {
    badge: "Motion Clarity",
    title: "Animated Range Bisection",
    text: "Watch the active interval shrink step-by-step with accessible keyboard scrubbing and full reduced-motion respect.",
  },
  {
    badge: "Code Sandbox",
    title: "Isolated Worker Execution",
    text: "Your binarySearch(arr, target) solution runs in an opaque-origin sandboxed Web Worker with a 1-second infinite-loop watchdog.",
  },
];

export default function HomePage() {
  return (
    <>
      <header>
        <div className="header-inner">
          <Link href="/" className="brand">
            <Mark />
            Midpoint
          </Link>
          <nav className="workspace-nav" aria-label="Primary">
            <a href="#how-it-works">How it works</a>
            <a href="#why-midpoint">Why Midpoint</a>
            <a href="#features">Features</a>
          </nav>
          <Link href="/lab" className="nav-cta">
            Open Binary Search Lab <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <main className="home-main">
        <section className="home-hero" aria-label="Introduction">
          <div className="home-hero-copy">
            <div className="eyebrow">
              <span className="dot" /> Kinetic Algorithm Studio · Powered by
              Gemini
            </div>
            <h1>
              Master Binary Search{" "}
              <em>by thinking in halves.</em>
            </h1>
            <p className="home-lead">
              Midpoint is an interactive binary search lab where tactile pointer
              sketching meets a domain-trained Gemini AI coach. Trace bounds on
              the array, ask any question live, verify your reasoning, and test
              real JavaScript code.
            </p>
            <div className="hero-actions">
              <Link href="/lab" className="btn-hero-primary">
                Launch Binary Search Lab <span aria-hidden="true">→</span>
              </Link>
              <a href="#how-it-works" className="btn-hero-secondary">
                See how it works
              </a>
            </div>
            <div className="hero-metrics" aria-label="Lab highlights">
              <div>
                <b>O(log n)</b>
                <span>3 steps to find 31</span>
              </div>
              <div>
                <b>Gemini AI</b>
                <span>Live pointer-aware chat</span>
              </div>
              <div>
                <b>6 Tests</b>
                <span>Sandboxed JS Code Lab</span>
              </div>
            </div>
          </div>

          <div className="home-hero-visual">
            <HeroMotion />
          </div>
        </section>

        <section
          id="how-it-works"
          className="home-section"
          aria-labelledby="how-heading"
        >
          <div className="section-head">
            <div className="eyebrow">
              <span className="dot" /> How it works
            </div>
            <h2 id="how-heading">
              Four focused steps from <em>intuition</em> to working code.
            </h2>
            <p>
              Use Midpoint efficiently by pairing visual pointer placement with
              live Gemini guidance before locking in your graded explanation.
            </p>
          </div>
          <div className="steps-grid">
            {WORKFLOW_STEPS.map((item) => (
              <article className="step-card" key={item.num}>
                <div className="step-meta">
                  <span className="step-num">{item.num}</span>
                  <span className="step-tag">{item.tag}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="why-midpoint"
          className="home-section"
          aria-labelledby="why-heading"
        >
          <div className="section-head">
            <div className="eyebrow">
              <span className="dot" /> Why this website was created
            </div>
            <h2 id="why-heading">
              Built to teach <em>why</em> bounds move — not just memorize code.
            </h2>
            <p>
              Off-by-one bugs happen when learners skip the invariant. Midpoint
              slows the critical moment down so every pointer update clicks.
            </p>
          </div>
          <div className="why-grid">
            {WHY_PILLARS.map((pillar) => (
              <article className="why-card" key={pillar.label}>
                <span className="why-label">{pillar.label}</span>
                <h3>{pillar.title}</h3>
                <p>{pillar.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="features"
          className="home-section"
          aria-labelledby="features-heading"
        >
          <div className="section-head">
            <div className="eyebrow">
              <span className="dot" /> Studio architecture
            </div>
            <h2 id="features-heading">
              Everything you need to learn efficiently in one workspace.
            </h2>
          </div>
          <div className="cap-grid">
            {CAPABILITIES.map((cap) => (
              <article className="cap-card" key={cap.title}>
                <span className="cap-badge">{cap.badge}</span>
                <h3>{cap.title}</h3>
                <p>{cap.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="home-cta-banner" aria-label="Start practicing">
          <div>
            <div className="eyebrow">
              <span className="dot" /> Ready when you are
            </div>
            <h2>
              Trace target <em>31</em> and ask Gemini anything along the way.
            </h2>
            <p>
              No sign-up required. Jump straight into the interactive array,
              Range Sketch, and live AI Coach.
            </p>
          </div>
          <Link href="/lab" className="btn-hero-primary">
            Open Binary Search Lab <span aria-hidden="true">→</span>
          </Link>
        </section>

        <footer>
          <span>
            <Mark small /> Midpoint
          </span>
          <div className="footer-links">
            <a href="#how-it-works">How it works</a>
            <a href="#why-midpoint">Why Midpoint</a>
            <Link href="/lab">Binary Search Lab</Link>
          </div>
          <small>Teach, don’t tell.</small>
        </footer>
      </main>
    </>
  );
}
