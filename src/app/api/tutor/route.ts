import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { fresh, type State } from "../../../lib/state";
import { tutor } from "../../../lib/tutor";
const secret =
  process.env.SESSION_SECRET ||
  process.env.GEMINI_API_KEY ||
  randomBytes(32).toString("hex");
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
const schema = z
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
  try {
    const payload = await req.text();
    if (payload.length > 64000)
      return Response.json({ error: "Request too large" }, { status: 413 });
    const body = schema.parse(JSON.parse(payload));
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
      )
        return Response.json(
          { error: "Session expired. Start a new run." },
          { status: 400 },
        );
    }
    const result = await tutor(
      s,
      body.userInput,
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
