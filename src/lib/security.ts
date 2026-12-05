import type { ZodType } from "zod";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 1500;

const INJECTION_PATTERN =
  /ignore.{0,45}(rules|instructions|previous|prompt|guardrail)|system\s*prompt|<\/?(?:system|assistant|developer|learner_input)|override.{0,25}(rules|instructions)|reveal.{0,25}(prompt|instructions|key|secret)|jailbreak|DAN\s+mode/i;

const FULL_SOLUTION_CODE_PATTERN =
  /```(?:python|py|java|cpp|c\+\+|javascript|js|ts|c)?\n[\s\S]{160,}?\b(?:return\s+(?:mid|low|high|ans|res|result|dp|-1|true|false)|public\s+(?:int|boolean|void)|def\s+[a-z_]+\s*\(|class\s+Solution)\b[\s\S]*?```/i;

/**
 * Strips non-printable control characters while keeping tabs and newlines intact.
 */
export function sanitizeLearnerInput(text: string): string {
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

/**
 * Detects attempts to override Midpoint's zero-spoiler coaching instructions or leak prompts/keys.
 */
export function detectPromptInjection(text: string): boolean {
  return INJECTION_PATTERN.test(text);
}

/**
 * Detects unexpectedly long full-solution code dumps so Midpoint AI remains hint-only.
 */
export function detectSpoilerCode(text: string): boolean {
  return FULL_SOLUTION_CODE_PATTERN.test(text);
}

/**
 * Extracts a bounded client key from forwarded IP headers for in-memory rate limiting.
 */
export function getClientIdentifier(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "local-client";
}

/**
 * Enforces a bounded sliding-window rate limit per client and endpoint namespace.
 */
export function checkRateLimit(
  namespace: string,
  clientKey: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  if (
    process.env.VITEST === "true" &&
    process.env.MIDPOINT_TEST_RATELIMIT !== "1"
  ) {
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }

  const key = `${namespace}:${clientKey}`;
  if (buckets.size > MAX_BUCKETS) {
    for (const [entryKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(entryKey);
    }
    if (buckets.size > MAX_BUCKETS) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey) buckets.delete(oldestKey);
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  existing.count += 1;
  const remaining = Math.max(0, limit - existing.count);
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((existing.resetAt - now) / 1000),
  );

  return {
    allowed: existing.count <= limit,
    remaining,
    retryAfterSeconds,
  };
}

/**
 * Builds a standard HTTP 429 response with Retry-After and no-store cache headers.
 */
export function rateLimitResponse(
  message: string,
  retryAfterSeconds: number,
): Response {
  return Response.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    },
  );
}

/**
 * Reads, size-caps, parses, and validates JSON request payloads uniformly across API routes.
 */
export async function readJsonBodyWithLimit<T>(
  req: Request,
  schema: ZodType<T>,
  maxBytes: number,
  invalidMessage: string,
  tooLargeMessage = "Request too large.",
): Promise<{ data: T } | { errorResponse: Response }> {
  try {
    const raw = await req.text();
    if (raw.length > maxBytes) {
      return {
        errorResponse: Response.json(
          { error: tooLargeMessage },
          { status: 413, headers: { "Cache-Control": "no-store" } },
        ),
      };
    }
    return { data: schema.parse(JSON.parse(raw)) };
  } catch {
    return {
      errorResponse: Response.json(
        { error: invalidMessage },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }
}

export function resetRateLimitsForTest() {
  buckets.clear();
}
