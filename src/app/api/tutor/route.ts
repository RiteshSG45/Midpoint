import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { fresh, type State } from "../../../lib/state";
import { tutor } from "../../../lib/tutor";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitResponse,
  readJsonBodyWithLimit,
  sanitizeLearnerInput,
} from "../../../lib/security";

// Never share external API credentials as HMAC signing keys.
const secret =
  process.env.SESSION_SECRET?.trim() || randomBytes(32).toString("hex");

function signature(state: State) {
  return createHmac("sha256", secret)
    .update(JSON.stringify(state))
    .digest("hex");
}

// On single-process servers, only unused continuation signatures are retained.
// On serverless runtimes (VERCEL=1), HMAC-signed states are verified statelessly with per-instance replay protection.
const pending = new Set<string>();
const used = new Set<string>();
const isServerless = Boolean(process.env.VERCEL);

function remember(token: string) {
  pending.add(token);
  const expiry = setTimeout(() => pending.delete(token), 60 * 60 * 1000);
  expiry.unref();
}

function consume(token: string) {
  if (isServerless) {
    if (used.has(token)) return false;
    used.add(token);
    const expiry = setTimeout(() => used.delete(token), 60 * 60 * 1000);
    expiry.unref();
    return true;
  }
  return pending.delete(token);
}

const tutorSchema = z
  .object({
    requestType: z.enum(["MESSAGE", "SHOW_SOLUTION"]),
    userInput: z.string().max(4096),
    sessionState: z.record(z.string(), z.unknown()).nullable(),
    signature: z
      .string()
      .regex(/^[0-9a-f]{64}$/)
      .nullable(),
  })
  .strict();

export async function POST(req: Request) {
  const rate = checkRateLimit("tutor", getClientIdentifier(req), 40, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(
      "Too many tutoring requests. Please wait a few seconds.",
      rate.retryAfterSeconds,
    );
  }

  const parsed = await readJsonBodyWithLimit(
    req,
    tutorSchema,
    64000,
    "Invalid or completed run.",
    "Request too large",
  );
  if ("errorResponse" in parsed) return parsed.errorResponse;
  const body = parsed.data;

  try {
    let s = fresh();
    if (body.sessionState) {
      s = body.sessionState as State;
      if (
        !body.signature ||
        !timingSafeEqual(
          Buffer.from(body.signature),
          Buffer.from(signature(s)),
        ) ||
        s.isComplete ||
        s.turnCount >= 3 ||
        !consume(body.signature)
      ) {
        return Response.json(
          { error: "Session expired. Start a new run." },
          { status: 400 },
        );
      }
    }

    const result = await tutor(
      s,
      sanitizeLearnerInput(body.userInput),
      body.requestType === "SHOW_SOLUTION",
    );
    const nextSignature = signature(result.updatedState);
    if (!result.updatedState.isComplete) remember(nextSignature);
    return Response.json(
      { ...result, signature: nextSignature },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Invalid or completed run." },
      { status: 400 },
    );
  }
}
