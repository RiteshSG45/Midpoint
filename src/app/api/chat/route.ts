import { GoogleGenAI } from "@google/genai";
import {
  buildCoachInstruction,
  buildFallbackHistoryInput,
  chatRequestSchema,
  formatTurnInput,
  resolveModelChain,
  type ChatRequest,
} from "../../../lib/aiCoach";

export const runtime = "nodejs";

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

  const ai = new GoogleGenAI({ apiKey });
  const models = resolveModelChain();
  const systemInstruction = buildCoachInstruction(body.chatMode);
  const turnInput = formatTurnInput(body.message, body.workspace);
  const history = body.history ?? [];
  const fallbackInput = buildFallbackHistoryInput(history, turnInput);

  let interactionStream: Awaited<ReturnType<typeof ai.interactions.create>> | null = null;
  let activeModel = models[0];
  let sawRateLimit = false;

  for (let idx = 0; idx < models.length; idx++) {
    const candidateModel = models[idx];
    if (idx === 0 && body.previousInteractionId) {
      try {
        interactionStream = await ai.interactions.create({
          model: candidateModel,
          system_instruction: systemInstruction,
          input: turnInput,
          previous_interaction_id: body.previousInteractionId,
          stream: true,
        });
        activeModel = candidateModel;
        break;
      } catch (err) {
        const status = extractStatus(err);
        if (status === 429) sawRateLimit = true;
        // If chaining failed (expired id or model quota), try history fallback below.
      }
    }

    try {
      interactionStream = await ai.interactions.create({
        model: candidateModel,
        system_instruction: systemInstruction,
        input: fallbackInput,
        stream: true,
      });
      activeModel = candidateModel;
      break;
    } catch (err) {
      const status = extractStatus(err);
      if (status === 429) sawRateLimit = true;
      if (status === 401 || status === 403) {
        return Response.json(
          { error: "The Gemini API key was rejected. Please check your key." },
          { status: 401 },
        );
      }
    }
  }

  if (!interactionStream) {
    return Response.json(
      {
        error: sawRateLimit
          ? "Gemini quota rate limit reached across available models. Wait a few seconds and try again, or connect your own Gemini API key."
          : "Gemini AI is temporarily unavailable. Please try again.",
      },
      { status: sawRateLimit ? 429 : 502 },
    );
  }

  const streamSource = interactionStream;
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let interactionId: string | null = null;
      let emittedText = false;
      const sendEvent = (payload: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
        );
      };

      sendEvent({ type: "meta", model: activeModel });

      try {
        for await (const event of streamSource) {
          if (req.signal.aborted) break;
          if (event.event_type === "interaction.created") {
            interactionId = event.interaction?.id ?? interactionId;
          } else if (
            event.event_type === "step.delta" &&
            event.delta?.type === "text" &&
            event.delta.text
          ) {
            emittedText = true;
            sendEvent({ type: "delta", text: event.delta.text });
          } else if (event.event_type === "interaction.completed") {
            interactionId = event.interaction?.id ?? interactionId;
          }
        }
        if (!req.signal.aborted) {
          if (!emittedText) {
            sendEvent({
              type: "error",
              error: "Gemini returned an empty response. Please try again.",
            });
          } else {
            sendEvent({ type: "done", interactionId, model: activeModel });
          }
        }
      } catch {
        if (!req.signal.aborted) {
          sendEvent({
            type: "error",
            error: "Stream interrupted while receiving Gemini response.",
          });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
    },
  });
}
