import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  buildCoachInstruction,
  chatRequestSchema,
  formatTurnInput,
  isExplicitHintRequest,
  MAX_AI_HINTS,
  resolveModelChain,
  type ChatRequest,
  type RequestKind,
} from "../../../lib/aiCoach";

export const runtime = "nodejs";
export const maxDuration = 60;

function extractStatus(err: unknown): number | undefined {
  if (err && typeof err === "object" && "status" in err) {
    const status = (err as { status?: unknown }).status;
    if (typeof status === "number") return status;
  }
  return undefined;
}

export async function POST(req: Request) {
  const userKey = req.headers.get("x-gemini-api-key")?.trim();
  const apiKey = userKey || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      { error: "Gemini API key is not configured on the server." },
      { status: 503 },
    );
  }

  let body: ChatRequest;
  try {
    const raw = await req.text();
    if (raw.length > 96000) {
      return Response.json({ error: "Request too large." }, { status: 413 });
    }
    body = chatRequestSchema.parse(JSON.parse(raw));
  } catch {
    return Response.json({ error: "Invalid chat request." }, { status: 400 });
  }

  const wantsHint =
    body.requestKind === "hint" || isExplicitHintRequest(body.message);
  if (body.requestKind === "hint" && body.aiHintsUsed >= MAX_AI_HINTS) {
    return Response.json(
      {
        error:
          "You have used all 2 hints for this run. You can still ask Gemini to check your attempt or solve the problem.",
      },
      { status: 400 },
    );
  }

  const effectiveKind: RequestKind =
    wantsHint && body.aiHintsUsed < MAX_AI_HINTS
      ? "hint"
      : body.chatMode === "solve" || body.requestKind === "solve"
        ? "solve"
        : "chat";
  const nextHintsUsed =
    effectiveKind === "hint"
      ? Math.min(MAX_AI_HINTS, body.aiHintsUsed + 1)
      : body.aiHintsUsed;

  const ai = new GoogleGenAI({ apiKey });
  const models = resolveModelChain();
  const systemInstruction = buildCoachInstruction(body.chatMode, {
    requestKind: effectiveKind,
    aiHintsUsed: body.aiHintsUsed,
  });
  const turnInput = formatTurnInput(body.message, body.workspace);
  const history = (body.history ?? []).slice(-16);

  const contents = [
    ...history.map((turn) => ({
      role: turn.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: turn.text }],
    })),
    { role: "user" as const, parts: [{ text: turnInput }] },
  ];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (payload: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
        );
      };

      let emittedText = false;
      let activeModel = models[0];
      let sawRateLimit = false;
      let authError = false;

      // Send an immediate comment heartbeat so proxies flush headers right away.
      controller.enqueue(encoder.encode(": connected\n\n"));

      for (const candidateModel of models) {
        if (req.signal.aborted) break;

        const attemptAbort = new AbortController();
        const onClientAbort = () => attemptAbort.abort();
        req.signal.addEventListener("abort", onClientAbort, { once: true });

        // Guard against stalled first-token responses so we can fail over quickly.
        let gotChunk = false;
        const firstTokenTimer = setTimeout(() => {
          if (!gotChunk) attemptAbort.abort();
        }, 12000);

        try {
          const thinkingLevel = candidateModel.startsWith("gemini-4")
            ? ThinkingLevel.LOW
            : ThinkingLevel.MINIMAL;

          const streamResult = await ai.models.generateContentStream({
            model: candidateModel,
            contents,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel },
              abortSignal: attemptAbort.signal,
            },
          });

          activeModel = candidateModel;
          let sentMeta = false;

          for await (const chunk of streamResult) {
            if (req.signal.aborted) break;
            if (chunk.text) {
              if (!gotChunk) {
                gotChunk = true;
                clearTimeout(firstTokenTimer);
              }
              if (!sentMeta) {
                sentMeta = true;
                sendEvent({
                  type: "meta",
                  model: activeModel,
                  requestKind: effectiveKind,
                  hintsUsed: nextHintsUsed,
                });
              }
              emittedText = true;
              sendEvent({ type: "delta", text: chunk.text });
            }
          }

          clearTimeout(firstTokenTimer);
          req.signal.removeEventListener("abort", onClientAbort);

          if (emittedText || req.signal.aborted) break;
        } catch (err) {
          clearTimeout(firstTokenTimer);
          req.signal.removeEventListener("abort", onClientAbort);

          if (req.signal.aborted) break;

          const status = extractStatus(err);
          if (status === 429) sawRateLimit = true;
          if (status === 401 || status === 403) {
            authError = true;
            break;
          }

          // If text already started streaming for this model, stop rather than mixing models.
          if (emittedText) break;
        }
      }

      if (!req.signal.aborted) {
        if (authError) {
          sendEvent({
            type: "error",
            error: "The Gemini API key was rejected. Please check your key.",
          });
        } else if (!emittedText) {
          sendEvent({
            type: "error",
            error: sawRateLimit
              ? "Gemini quota rate limit reached across models. Please wait a few seconds and try again, or enter your own API key."
              : "Gemini AI did not return a response in time. Please try again.",
          });
        } else {
          sendEvent({
            type: "done",
            model: activeModel,
            requestKind: effectiveKind,
            hintsUsed: nextHintsUsed,
          });
        }
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
