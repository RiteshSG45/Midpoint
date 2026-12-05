# Midpoint

A zero-login Binary Search practice lab. Explain the search for 31 in the fixed nine-element array. The tutor gives up to two hints across three learner turns and assesses the explanation when the run ends.

## Run locally

Use Node.js 24 and npm. In this workspace the dependencies are already installed. For a fresh checkout or extracted archive, first run `npm ci`.

```sh
npm run dev
```

Open the local address printed by Next.js, normally http://localhost:3000. For an optimized build, run `npm run build` and then `npm start`. If port 3000 is busy, run `npm run dev -- --port 3100`.

## Enable Gemini

Open `.env.local` in the project root (for a fresh download, copy `.env.example` to `.env.local` first). Set `GEMINI_API_KEY` to your own free-tier Gemini developer API key, then restart Next.js. The default model is `gemini-flash-latest`. The optional `GEMINI_MODEL` setting accepts another compatible model enabled for your free-tier account. Keep credentials out of Git and client-side variables.

Submit an original explanation, such as “I would check each element in order.” An evaluated response without the amber fallback badge indicates the provider supplied a valid classification. Empty submissions, explicit solution requests, and recognized injection attempts use the deterministic path without a provider call.

## Practice

1. Read the indexed array and explanation checklist. Expand the concept notes if needed.
2. Type your reasoning and press Enter or Send. Shift+Enter inserts a line break. Sending whitespace counts as a turn.
3. A neutral clarification may occur only on the first turn. A correct explanation ends the run immediately. Success independently earns Demonstrated Understanding, and success after a hint earns Developing.
4. Show Solution ends the run immediately with Getting Started. An incomplete third turn also opens the canonical trace. Step through its three comparisons to see the middle element and discarded cells.
5. Start New Run clears the conversation, input, assessment and all counters.

## Implementation

Next.js App Router, React, TypeScript, Tailwind and custom CSS. The tutor route uses Gemini's REST endpoint and validates structured output with Zod. Gemini can write one personalized hint per permitted hint turn. Midpoint checks the proposed question and uses the local hint when it fails validation. End-of-run findings include a checkpoint, a learner quotation and an observation. The server verifies that each excerpt occurs in a learner submission before displaying the finding. Clarifications, redirects, counters and understanding labels remain controlled by the state machine. The fallback handles missing credentials, provider errors, a ten-second timeout, and invalid structured output after one retry. Its deterministic recognizer is narrower than the model for unusual prose.

- `src/lib/card.ts` holds the fixed exercise, reference trace and grounding text.
- `src/lib/state.ts` applies caps, assessments and hint progression.
- `src/lib/tutor.ts` classifies messages and handles provider failure.
- `src/app/api/tutor/route.ts` validates requests and signs continuation state. A single-use signature prevents replay within the local server. Unused continuations expire after one hour or a server restart. Only signatures are held in memory.
- `src/app/page.tsx` provides the responsive workspace and handles reset during pending responses.
- `src/app/TracePlayer.tsx` replays the canonical worked solution.

No accounts, analytics, tracking cookies, browser persistence, or conversation database. When Gemini is configured, learner text and current conversation history are sent to Google for evaluation. Use exercise reasoning only.

## Verification

`npm test` runs the ten PRD scenarios plus malformed provider output, signed request validation, concurrent replay and provider status variants. `npm run build` checks TypeScript and generates the production page and tutor route. The local delivery was also exercised through the rendered interface with a DOM harness.

## Delivery scope

Prepared for local use. A real Gemini call requires the user's server-side key. Before multi-instance deployment, replace the single-process continuation registry with a shared atomic consume operation and configure a stable SESSION_SECRET. Public hosting is deferred at the owner's request.

## Trace notebook and review

Choose **Trace notebook** in the response dock to record low, high, middle index and inspected value. Add a comparison for each iteration, then record the final index and inspection count. You can switch between written reasoning and the table while drafting. Only Send submits the selected format, using one turn. Drafts stay in memory and reset with the run.

After assessment, the last submitted table is compared with the reference, including omitted steps and extra inspections. The replay shows all three pointers, with a keyboard-accessible comparison scrubber. Successful learners can open the replay from their assessment too.

## Motion and playback

After a run, choose **Play trace** to watch the active interval shrink and the midpoint move. Pause at a comparison or use the slider or arrow buttons to take control. Replay starts again from the initial bounds. The workspace respects the device's reduced-motion preference, with the same values and decisions available in every frame.

## Post-run JavaScript lab

Open **JavaScript code lab** in the assessment and implement `binarySearch(arr, target)`. Run six tests covering the practice array, first and last positions, an absent target, an empty array, and a single element. Each row shows the input, expected index and returned result. Code runs locally in a dedicated worker launched from an opaque-origin sandboxed frame. A one-second watchdog stops a stalled run. Editing the implementation clears its old results. Starting a new tutoring run clears the code draft and cancels pending execution.

Notebook hints now address the first unresolved entry and progress on the next attempt. If the third attempt remains incomplete, the assessment identifies that entry and recommends a focused revision. Fallback replies retain their mode label in the conversation.
