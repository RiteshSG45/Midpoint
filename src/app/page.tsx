import Link from "next/link";
import { HeroMotion } from "./HeroMotion";
import { Mark } from "./Mark";

const WORKFLOW_STEPS = [
  {
    num: "01",
    tag: "Visual Sketch",
    title: "Sketch Low, Mid & High",
    detail:
      "Click array cells to place pointers, watch the active window contract, and capture comparisons into your Trace Notebook.",
  },
  {
    num: "02",
    tag: "Gemini AI",
    title: "Ask, Use 2 Hints, or Solve",
    detail:
      "Chat live with Gemini AI synced to your pointers. Use up to 2 targeted hints, then ask any follow-up or switch to Solve.",
  },
  {
    num: "03",
    tag: "Graded Check",
    title: "Verify in 3 Turns",
    detail:
      "Submit your prose explanation or trace table. Midpoint checks every midpoint, bound update, and inspection count.",
  },
  {
    num: "04",
    tag: "Code Lab",
    title: "Replay & Run 6 JS Tests",
    detail:
      "Scrub the animated trace player, then implement binarySearch(arr, target) against 6 isolated edge-case tests.",
  },
];

const COMPARISON_ROWS = [
  {
    aspect: "Understanding bounds",
    passive: "Memorize mid + 1 / mid - 1 without seeing why",
    midpoint: "Place Low, Mid, High directly on the array and watch the window shrink",
  },
  {
    aspect: "When you get stuck",
    passive: "Either guess blindly or read the full answer immediately",
    midpoint: "Use 2 targeted AI hints first, then freely ask or walk through solving",
  },
  {
    aspect: "Code verification",
    passive: "No edge-case feedback on empty or 1-element arrays",
    midpoint: "Sandboxed JavaScript Code Lab with 6 cases and a 1s watchdog",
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
              <span className="dot" /> Kinetic Algorithm Studio · Gemini Coach
            </div>
            <h1>
              Master Binary Search <em>by thinking in halves.</em>
            </h1>
            <p className="home-lead">
              An interactive studio where tactile pointer sketching meets a
              pointer-aware Gemini AI coach. Trace bounds visually, spend up to
              2 guided hints, solve edge cases, and test real JavaScript.
            </p>
            <div className="hero-actions">
              <Link href="/lab" className="btn-hero-primary">
                Launch Binary Search Lab <span aria-hidden="true">→</span>
              </Link>
              <a href="#how-it-works" className="btn-hero-secondary">
                How it works
              </a>
            </div>
            <div className="hero-metrics" aria-label="Lab highlights">
              <div>
                <b>O(log n)</b>
                <span>3 steps to find 31</span>
              </div>
              <div>
                <b>2 Hints + AI</b>
                <span>Unlimited solve chat</span>
              </div>
              <div>
                <b>6 JS Tests</b>
                <span>Sandboxed Code Lab</span>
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
              Four crisp stages from <em>intuition</em> to working code.
            </h2>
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
          <div className="why-split">
            <div className="why-story">
              <div className="eyebrow">
                <span className="dot" /> Why this website was created
              </div>
              <h2 id="why-heading">
                Built so every pointer update <em>actually clicks.</em>
              </h2>
              <p>
                Off-by-one bugs happen when learners memorize{" "}
                <code>while (low &lt;= high)</code> without seeing the loop
                invariant. Midpoint slows down the moment of decision: you place
                pointers on real indices, test your reasoning against a
                domain-trained Gemini coach (with a 2-hint guardrail), and verify
                your solution in code.
              </p>
              <div className="why-pills">
                <span>Zero login required</span>
                <span>Live pointer awareness</span>
                <span>Model quota failover</span>
              </div>
            </div>

            <div className="why-matrix">
              <div className="matrix-head">
                <span>Passive Study</span>
                <span>Midpoint Studio</span>
              </div>
              {COMPARISON_ROWS.map((row) => (
                <div className="matrix-row" key={row.aspect}>
                  <small>{row.aspect}</small>
                  <div>
                    <p className="matrix-old">{row.passive}</p>
                    <p className="matrix-new">{row.midpoint}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="home-cta-banner" aria-label="Start practicing">
          <div>
            <div className="eyebrow">
              <span className="dot" /> Ready to practice
            </div>
            <h2>
              Find target <em>31</em> and ask Gemini anything along the way.
            </h2>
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
