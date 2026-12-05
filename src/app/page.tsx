import Link from "next/link";
import { HeroMotion } from "./HeroMotion";
import { Mark } from "./Mark";

const WORKFLOW_STEPS = [
  {
    num: "01",
    tag: "Problem Input",
    title: "Paste Any Problem Statement",
    detail:
      "Drop in any coding, DSA, math, or logic problem statement — or pick a sample like Binary Search, Two Sum, or Sliding Window.",
  },
  {
    num: "02",
    tag: "AI Analyzer",
    title: "Extract Pattern & Edge Cases",
    detail:
      "Midpoint AI analyzes your problem in seconds, surfacing the core algorithmic pattern, constraints, and tricky boundary cases.",
  },
  {
    num: "03",
    tag: "Progressive Hints",
    title: "Unlock Hints 1 → 2 → 3",
    detail:
      "Reveal intuition, core mechanism, and edge-case hints step by step — never a full copy-paste solution spoiler.",
  },
  {
    num: "04",
    tag: "Attempt Check",
    title: "Verify Your Own Approach",
    detail:
      "Draft your idea or partial code in the scratchpad and ask the Hint Coach to catch bugs and guide your next move.",
  },
];

const COMPARISON_ROWS = [
  {
    aspect: "When you paste a problem",
    passive: "Standard AI dumps the complete code immediately",
    midpoint: "AI Analyzer identifies pattern, constraints, and 3 progressive hints",
  },
  {
    aspect: "While you think",
    passive: "Passive reading hides off-by-one and edge-case blind spots",
    midpoint: "Hint Coach inspects your own draft or pointers without spoiling",
  },
  {
    aspect: "Long-term skill",
    passive: "Copy-paste dependency that breaks in interviews",
    midpoint: "Real algorithmic intuition built by solving each step yourself",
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
            Open AI Analyzer <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <main className="home-main">
        <section className="home-hero" aria-label="Introduction">
          <div className="home-hero-copy">
            <div className="eyebrow">
              <span className="dot" /> Hint-First AI Problem Analyzer
            </div>
            <h1>
              Solve Any Problem <em>one sharp hint at a time.</em>
            </h1>
            <p className="home-lead">
              Paste any Problem Statement into Midpoint. Instead of handing out
              the full solution, our Gemini-powered AI Analyzer breaks down the
              pattern, constraints, and progressive hints so you build real
              problem-solving mastery.
            </p>
            <div className="hero-actions">
              <Link href="/lab" className="btn-hero-primary">
                Launch AI Problem Analyzer <span aria-hidden="true">→</span>
              </Link>
              <a href="#how-it-works" className="btn-hero-secondary">
                How it works
              </a>
            </div>
            <div className="hero-metrics" aria-label="Studio highlights">
              <div>
                <b>Any Problem</b>
                <span>DSA, logic &amp; coding prompts</span>
              </div>
              <div>
                <b>3-Tier Hints</b>
                <span>Intuition → Core → Edge</span>
              </div>
              <div>
                <b>No Spoilers</b>
                <span>Checks your own attempt</span>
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
              Four deliberate stages from <em>problem statement</em> to mastery.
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
                AI shouldn’t steal the <em>aha!</em> moment.
              </h2>
              <p>
                Generic AI chats make it effortless to get a full solution in
                one click — and effortless to forget how it worked five minutes
                later. Midpoint was built as a dedicated{" "}
                <code>Hints-Only Analyzer</code>: you supply any problem
                statement, unlock only as many hints as you need, and test your
                own reasoning until you crack it.
              </p>
              <div className="why-pills">
                <span>Zero full spoilers</span>
                <span>Draft &amp; pointer inspection</span>
                <span>Zero login required</span>
              </div>
            </div>

            <div className="why-matrix">
              <div className="matrix-head">
                <span>Generic AI Chat</span>
                <span>Midpoint AI Analyzer</span>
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

        <section className="home-cta-banner" aria-label="Start analyzing">
          <div>
            <div className="eyebrow">
              <span className="dot" /> Ready to think
            </div>
            <h2>
              Paste your next problem statement and unlock <em>only the hints you need.</em>
            </h2>
          </div>
          <Link href="/lab" className="btn-hero-primary">
            Open AI Problem Analyzer <span aria-hidden="true">→</span>
          </Link>
        </section>

        <footer>
          <span>
            <Mark small /> Midpoint
          </span>
          <div className="footer-links">
            <a href="#how-it-works">How it works</a>
            <a href="#why-midpoint">Why Midpoint</a>
            <Link href="/lab">AI Analyzer</Link>
          </div>
          <small>Hints that teach — never full spoilers.</small>
        </footer>
      </main>
    </>
  );
}
