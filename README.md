# Midpoint — AI Problem Analyzer & Hint-First Coach

Midpoint is an interactive **Binary Search studio** and **Multi-Language AI Problem Analyzer** powered by **Midpoint AI × Gemini**. Rather than handing out copy-paste answers, Midpoint analyzes problem statements across **Python**, **Java**, **C / C++**, **JavaScript**, and general **DSA** to provide structured, spoiler-free hints, language guardrails, complexity analysis, manual dry runs, and live code feedback.

## Core Capabilities

- **Visual Binary Search Studio (`/lab`)**:
  - **Range Sketch**: Interactive 9-cell array board for placing `Low`, `Mid`, and `High` pointers cleanly with zero turn penalty.
  - **Trace Notebook & 3-Turn Graded Practice**: Compare written reasoning or tabular search logs against the verified bisection trace (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`), using server-signed HMAC continuation state (`/api/tutor`).
  - **Canonical Trace Player & Sandboxed JavaScript Lab**: Scrub through each verified comparison (`TracePlayer`) and test `binarySearch(arr, target)` inside an opaque-origin `<iframe sandbox="allow-scripts">` Web Worker with a `1000ms` execution watchdog (`CodeLab`).
- **Left Sidebar + Multi-Language Problem Showcase (`/lab`)**:
  - **Curated Language Tracks**: Switch seamlessly between **Binary Search Studio**, **Python**, **Java**, **C / C++**, **DSA**, or paste **+ Custom** problem statements.
  - **Midpoint AI × Gemini Problem Analyzer (`/api/analyze`)**: Produces 3 progressive hints (`Hint 01` → `03`), constraints, edge cases, guiding questions, and language-specific guardrails (e.g., Python `//` floor division and `deque.popleft()`, Java/C++ overflow-safe midpoints, C++ `size_t` underflow protection), backed by an in-memory LRU+TTL cache (`X-Midpoint-Cache: HIT | MISS`).
- **Midpoint AI × Gemini Coaching (`/api/chat`)**:
  - **Spoiler-Free Coaching**: Streams personalized hints via SSE using `@google/genai` (`gemini-3.5-flash-lite`) with an automatic first-token watchdog (`7500ms`) and seamless fallback to Midpoint's deterministic hint engine (`src/lib/hintEngine.ts`) so the chat never hangs.
  - **Hint Depth & Interactive Tools**: Choose **Subtle**, **Focused**, or **Guided** depth, and invoke **Next hint**, **Check attempt**, **Complexity check**, **Dry-run trace**, or **Adversarial tests** at any stage.

## Architecture Overview

- [src/app/page.tsx](file:///Users/riteshsg/Documents/Midpoint/src/app/page.tsx) — Homepage with interactive bisection / multi-language `HeroMotion`, scroll-triggered reveals (`ScrollReveal`), studio tracks, and workflow overview.
- [src/app/lab/page.tsx](file:///Users/riteshsg/Documents/Midpoint/src/app/lab/page.tsx) — Two-zone Left Sidebar + Right Showcase workspace hosting Binary Search Studio and Multi-Language Problem Analyzer.
- [src/app/AiChat.tsx](file:///Users/riteshsg/Documents/Midpoint/src/app/AiChat.tsx) — Streaming SSE AI coach client with memoized Markdown/table rendering, hint depth controls, and quick actions.
- [src/lib/hintEngine.ts](file:///Users/riteshsg/Documents/Midpoint/src/lib/hintEngine.ts) — Multi-pattern deterministic analyzer, language detector, attempt inspector, and offline hint generator.
- [src/lib/geminiHints.ts](file:///Users/riteshsg/Documents/Midpoint/src/lib/geminiHints.ts) — `@google/genai` integration with structured JSON output (`Type`), streaming first-chunk watchdog, bounded LRU cache, and spoiler-code checks.
- [src/lib/security.ts](file:///Users/riteshsg/Documents/Midpoint/src/lib/security.ts) — Sliding-window IP rate limiter, shared JSON body size/Zod validator, control-character sanitization, prompt-injection detection, and full-code spoiler guard.
- [src/app/api/analyze/route.ts](file:///Users/riteshsg/Documents/Midpoint/src/app/api/analyze/route.ts), [src/app/api/chat/route.ts](file:///Users/riteshsg/Documents/Midpoint/src/app/api/chat/route.ts), [src/app/api/tutor/route.ts](file:///Users/riteshsg/Documents/Midpoint/src/app/api/tutor/route.ts) — Hardened route handlers.
- [next.config.ts](file:///Users/riteshsg/Documents/Midpoint/next.config.ts) — Strict HTTP security headers (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `HSTS`) and compression.

## Security & Accessibility

- **Zero Client Secrets**: `GEMINI_API_KEY`, `GEMINI_MODEL`, and `SESSION_SECRET` stay strictly server-side; `.env*` is gitignored.
- **Abuse & Injection Defense**: All API endpoints enforce rate limits (`429` + `Retry-After`), body-size caps (`413`), Zod strict validation (`400`), input sanitization, prompt-injection clamping, and `no-store` cache directives.
- **Accessibility**: Keyboard skip links (`Skip to main content`), WAI-ARIA `tablist`/`tabpanel` keyboard navigation (`ArrowLeft`/`ArrowRight`), live status regions (`aria-live="polite"`), semantic heading progression, `:focus-visible` outlines, and `prefers-reduced-motion` compliance.

## Local Setup & Verification

```sh
cp .env.example .env.local
# Add your server-side GEMINI_API_KEY and optional SESSION_SECRET
npm ci
npm test
npx tsc --noEmit
npm run build
npm run dev
```

`npm test` executes the full Vitest suite covering problem pattern classification, multi-language guardrails, spoiler/injection defense, rate limiting, SSE chat streaming, signed tutor state integrity, trace notebook comparisons, and Web Worker timeout termination.
