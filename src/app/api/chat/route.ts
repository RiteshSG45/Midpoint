import {
  chatRequestSchema,
  runMidpointHintCoach,
  type ChatRequest,
} from "../../../lib/aiCoach";
import {
  isGeminiEnabled,
  streamGeminiPersonalizedHint,
} from "../../../lib/geminiHints";

export async function POST(req: Request) {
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

  const { reply: fallbackReply, analysis, requestKind } =
    runMidpointHintCoach(body);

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

        const tokens = fallbackReply.match(/\S+\s*/g) ?? [fallbackReply];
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

      if (isGeminiEnabled()) {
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
      "Content-Type": "text-event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
