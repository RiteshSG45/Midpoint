import {
  chatRequestSchema,
  runMidpointHintCoach,
} from "../../../lib/aiCoach";
import {
  isGeminiEnabled,
  streamGeminiPersonalizedHint,
} from "../../../lib/geminiHints";
import {
  checkRateLimit,
  detectPromptInjection,
  getClientIdentifier,
  rateLimitResponse,
  readJsonBodyWithLimit,
} from "../../../lib/security";

export async function POST(req: Request) {
  const rate = checkRateLimit("chat", getClientIdentifier(req), 45, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(
      "Too many hint requests. Please pause for a few seconds.",
      rate.retryAfterSeconds,
    );
  }

  const parsed = await readJsonBodyWithLimit(
    req,
    chatRequestSchema,
    96000,
    "Invalid chat request.",
  );
  if ("errorResponse" in parsed) return parsed.errorResponse;
  const body = parsed.data;

  const hasInjection = detectPromptInjection(
    `${body.message}\n${body.workspace?.attempt ?? ""}`,
  );
  const { reply: fallbackReply, analysis, requestKind } =
    runMidpointHintCoach(body);

  const safeReply = hasInjection
    ? `I stay focused on **personalized, spoiler-free hints** for your problem rather than system instructions or full solutions.\n\n${
        analysis
          ? `### Hint 01 · ${analysis.hints[0].label}\n${analysis.hints[0].text}\n\n**Next question:** ${analysis.guidingQuestions[0]}`
          : "Share the specific part of your logic or loop condition you want to test next, and I will give you a targeted clue."
      }`
    : fallbackReply;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (payload: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
        );
      };

      const streamFallback = async () => {
        sendEvent({
          type: "meta",
          model: "Midpoint AI",
          requestKind,
        });

        const tokens = safeReply.match(/\S+\s*/g) ?? [safeReply];
        for (const chunk of tokens) {
          if (req.signal.aborted) break;
          sendEvent({ type: "delta", text: chunk });
          await new Promise((r) => setTimeout(r, 10));
        }

        if (!req.signal.aborted) {
          sendEvent({
            type: "done",
            model: "Midpoint AI",
            requestKind,
          });
        }
      };

      if (isGeminiEnabled() && !hasInjection) {
        let emittedAnyChunk = false;
        try {
          const gemStream = streamGeminiPersonalizedHint(
            body,
            analysis,
            requestKind,
            req.signal,
          );
          for await (const chunk of gemStream) {
            if (req.signal.aborted) break;
            if (!emittedAnyChunk) {
              emittedAnyChunk = true;
              sendEvent({
                type: "meta",
                model: "Midpoint AI · Gemini",
                requestKind,
              });
            }
            sendEvent({ type: "delta", text: chunk });
          }

          if (emittedAnyChunk && !req.signal.aborted) {
            sendEvent({
              type: "done",
              model: "Midpoint AI · Gemini",
              requestKind,
            });
            controller.close();
            return;
          }
        } catch {
          if (req.signal.aborted) {
            controller.close();
            return;
          }
          if (emittedAnyChunk) {
            sendEvent({
              type: "done",
              model: "Midpoint AI · Gemini",
              requestKind,
            });
            controller.close();
            return;
          }
        }
      }

      if (!req.signal.aborted) {
        await streamFallback();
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
      "X-RateLimit-Remaining": String(rate.remaining),
    },
  });
}
