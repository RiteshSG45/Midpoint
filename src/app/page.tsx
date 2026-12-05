import Link from "next/link";
import { HeroMotion } from "./HeroMotion";
import { Mark } from "./Mark";
import { ScrollReveal } from "./ScrollReveal";

const WORKFLOW_STEPS = [
  {
    num: "01",
    tag: "Primary Focus",
    title: "Master Binary Search Visually",
    detail:
      "Place Low, Mid, and High pointers directly on the sorted array, log comparisons in the Trace Notebook, and pass 6 JS tests.",
  },
  {
    num: "02",
    tag: "Multi-Language",
    title: "Pick Python, Java, C++ or Custom",
    detail:
      "Use the left sidebar to switch to Python, Java, C / C++, or paste any custom DSA/coding problem statement.",
  },
  {
    num: "03",
    tag: "AI Hint Engine",
    title: "Unlock Hints Without Spoilers",
    detail:
      "Midpoint's in-house AI Analyzer detects patterns, constraints, and 3 progressive hints — never dumping full code.",
  },
  {
    num: "04",
    tag: "Attempt Check",
    title: "Debug Your Own Draft",
    detail:
      "Share your draft code or pointers. Our Hint Coach catches off-by-one, overflow, and complexity traps on the spot.",
  },
];

const TRACK_CARDS = [
  {
    badge: "Core Focus",
    title: "Binary Search Studio",
    desc: "Tactile 9-cell pointer sketch, bisection motion replay, 3-turn grading, and isolated Web Worker JS tests.",
    href: "/lab",
    cta: "Open Binary Search",
  },
  {
    badge: "Python",
    title: "Python Problem Hints",
    desc: "Rotated search, sliding windows, and dict lookups with floor-division (//) and deque guardrails.",
    href: "/lab?track=python",
    cta: "Explore Python",
  },
  {
    badge: "Java",
    title: "Java Problem Hints",
    desc: "Peak search, ArrayDeque stacks, and BFS grids with overflow-safe midpoints and .equals() reminders.",
    href: "/lab?track=java",
    cta: "Explore Java",
  },
  {
    badge: "C / C++",
    title: "C & C++ Problem Hints",
    desc: "Lower-bound binary search, two pointers, and DP with size_t underflow and vector reference hints.",
    href: "/lab?track=cpp",
    cta: "Explore C / C++",
  },
];

const COMPARISON_ROWS = [
  {
    aspect: "Primary mastery",
    passive: "Memorize binary search code without feeling how bounds move",
    midpoint:
      "Sketch Low, Mid, High on the array and watch half the range vanish",
  },
  {
    aspect: "Other problem statements",
    passive: "Generic AI dumps full Python/Java/C++ code immediately",
    midpoint:
      "Midpoint's own AI Analyzer gives 3 progressive hints + language gotchas",
  },
  {
    aspect: "Debugging attempts",
    passive: "No feedback on subtle overflow, floor, or loop traps",
    midpoint:
      "Hint Coach inspects your draft and points out the exact bug with a hint",
  },
];

export default function HomePage() {
  return (
    <>
      <nav className="skip-links" aria-label="Skip links">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <a href="#tracks" className="skip-link">
          Skip to studio tracks
        </a>
        <a href="#how-it-works" className="skip-link">
          Skip to how it works
        </a>
        <a href="#why-midpoint" className="skip-link">
          Skip to why Midpoint
        </a>
      </nav>
      <header>
        <div className="header-inner">
          <Link href="/" className="brand" aria-current="page">
            <Mark />
            Midpoint
          </Link>
          <nav className="workspace-nav" aria-label="Primary navigation">
            <a href="#tracks">Tracks</a>
            <a href="#how-it-works">How it works</a>
            <a href="#why-midpoint">Why Midpoint</a>
            <Link href="/lab?track=python">Python</Link>
            <Link href="/lab?track=java">Java</Link>
            <Link href="/lab?track=cpp">C / C++</Link>
            <Link href="/lab?track=custom">Custom AI</Link>
          </nav>
          <Link href="/lab" className="nav-cta">
            Open Studio <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="home-main">
        <section className="home-hero" aria-labelledby="hero-heading">
          <div className="home-hero-copy">
            <div className="eyebrow hero-stagger hero-s1">
              <span className="dot" /> Binary Search Core · Multi-Language AI
              Hints
            </div>
            <h1 id="hero-heading" className="hero-stagger hero-s2">
              Master Binary Search <em>&amp; solve any problem by hints.</em>
            </h1>
            <p className="home-lead hero-stagger hero-s3">
              Built around an interactive Binary Search studio — with a
              dedicated multi-language sidebar for Python, Java, C / C++, and
              custom problem statements powered directly by{" "}
              <strong>Midpoint AI with Gemini</strong> for personalized hints.
            </p>
            <div className="hero-actions hero-stagger hero-s4">
              <Link href="/lab" className="btn-hero-primary">
                Launch Binary Search &amp; AI Studio{" "}
                <span aria-hidden="true">→</span>
              </Link>
              <a href="#tracks" className="btn-hero-secondary">
                Browse problem tracks
              </a>
            </div>
            <div
              className="hero-metrics hero-stagger hero-s5"
              aria-label="Studio highlights"
            >
              <div>
                <b>Binary Search</b>
                <span>Interactive pointer studio</span>
              </div>
              <div>
                <b>Python · Java · C++</b>
                <span>Multi-language tracks</span>
              </div>
              <div>
                <b>Midpoint × Gemini</b>
                <span>100% hints, zero spoilers</span>
              </div>
            </div>
          </div>

          <div className="home-hero-visual hero-stagger hero-s3">
            <HeroMotion />
          </div>
        </section>

        <section
          id="tracks"
          className="home-section"
          aria-labelledby="tracks-heading"
        >
          <ScrollReveal className="section-head">
            <div className="eyebrow">
              <span className="dot" /> Studio Tracks
            </div>
            <h2 id="tracks-heading">
              Start with <em>Binary Search</em>, or jump into any language track.
            </h2>
          </ScrollReveal>
          <div className="tracks-grid">
            {TRACK_CARDS.map((card, idx) => (
              <ScrollReveal key={card.title} delayMs={idx * 75} className="reveal-card-wrap">
                <Link href={card.href} className="track-card">
                  <span className="track-badge">{card.badge}</span>
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                  <span className="track-cta">
                    {card.cta} <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </section>

        <section
          id="how-it-works"
          className="home-section"
          aria-labelledby="how-heading"
        >
          <ScrollReveal className="section-head">
            <div className="eyebrow">
              <span className="dot" /> How it works
            </div>
            <h2 id="how-heading">
              Four deliberate steps from <em>problem statement</em> to mastery.
            </h2>
          </ScrollReveal>
          <div className="steps-grid">
            {WORKFLOW_STEPS.map((item, idx) => (
              <ScrollReveal key={item.num} delayMs={idx * 75} className="reveal-card-wrap">
                <article className="step-card">
                  <div className="step-meta">
                    <span className="step-num">{item.num}</span>
                    <span className="step-tag">{item.tag}</span>
                  </div>
                  <div className="step-progress" aria-hidden="true">
                    <i
                      style={{
                        width: `${(idx + 1) * 25}%`,
                      }}
                    />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </section>

        <section
          id="why-midpoint"
          className="home-section"
          aria-labelledby="why-heading"
        >
          <ScrollReveal>
            <div className="why-split">
              <div className="why-story">
                <div className="eyebrow">
                  <span className="dot" /> Why this website was created
                </div>
                <h2 id="why-heading">
                  Hints build skill. <em>Spoilers steal it.</em>
                </h2>
                <p>
                  Most coding platforms either throw you at a blank editor or let
                  an LLM hand out the full solution. Midpoint puts tactile{" "}
                  <code>Binary Search</code> intuition front and center, and
                  powers every Python, Java, C/C++, and custom problem with our
                  own Hint-First AI Analyzer.
                </p>
                <div className="why-pills">
                  <span>Instant in-house AI</span>
                  <span>Language-specific hints</span>
                  <span>Zero login required</span>
                </div>
              </div>

              <div className="why-matrix">
                <div className="matrix-head">
                  <span>Typical Sites</span>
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
          </ScrollReveal>
        </section>

        <ScrollReveal delayMs={60}>
          <section className="home-cta-banner" aria-labelledby="cta-heading">
            <svg
              className="cta-orbit-art"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <circle
                cx="100"
                cy="100"
                r="76"
                fill="none"
                stroke="rgba(78,242,200,0.22)"
                strokeWidth="1.2"
                strokeDasharray="6 8"
              />
              <circle
                cx="100"
                cy="100"
                r="48"
                fill="none"
                stroke="rgba(255,178,125,0.22)"
                strokeWidth="1"
                strokeDasharray="3 6"
              />
              <circle cx="176" cy="100" r="3.5" fill="#4ef2c8" />
            </svg>
            <div>
              <div className="eyebrow">
                <span className="dot" /> Ready to practice
              </div>
              <h2 id="cta-heading">
                Trace <em>Binary Search</em> or analyze any Python, Java, or C++
                problem.
              </h2>
            </div>
            <Link href="/lab" className="btn-hero-primary">
              Open Studio Workspace <span aria-hidden="true">→</span>
            </Link>
          </section>
        </ScrollReveal>

        <footer aria-label="Site footer">
          <span>
            <Mark small /> Midpoint
          </span>
          <nav className="footer-links" aria-label="Footer navigation">
            <a href="#tracks">Tracks</a>
            <a href="#how-it-works">How it works</a>
            <a href="#why-midpoint">Why Midpoint</a>
            <Link href="/lab">Binary Search Studio</Link>
            <Link href="/lab?track=python">Python</Link>
            <Link href="/lab?track=java">Java</Link>
            <Link href="/lab?track=cpp">C / C++</Link>
            <Link href="/lab?track=custom">Custom Analyzer</Link>
            <a href="#main-content">Back to top ↑</a>
          </nav>
          <small>Hints that teach — never full spoilers.</small>
        </footer>
      </main>
    </>
  );
}
