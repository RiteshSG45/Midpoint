import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import {
  ANALYZER_SYSTEM_INSTRUCTION,
  analysisSchema,
  analyzeRequestSchema,
  type ProblemAnalysis,
} from "../../../lib/analyzer";
import { resolveModelChain } from "../../../lib/aiCoach";

export const runtime = "nodejs";
export const maxDuration = 60;

const { $schema: _dialect, ...jsonSchema } = z.toJSONSchema(analysisSchema);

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

  let body: z.infer<typeof analyzeRequestSchema>;
  try {
    const raw = await req.text();
    if (raw.length > 32000) {
      return Response.json({ error: "Problem statement is too long." }, { status: 413 });
    }
    body = analyzeRequestSchema.parse(JSON.parse(raw));
  } catch {
    return Response.json(
      { error: "Please enter a valid problem statement (at least 10 characters)." },
      { status: 400 },
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const models = resolveModelChain();
  const safeProblem = body.problemStatement
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  let sawRateLimit = false;
  let authError = false;

  for (const candidateModel of models) {
    const attemptAbort = new AbortController();
    const timer = setTimeout(() => attemptAbort.abort(), 14000);
    try {
      const thinkingLevel = candidateModel.startsWith("gemini-4")
        ? ThinkingLevel.LOW
        : ThinkingLevel.MINIMAL;

      const response = await ai.models.generateContent({
        model: candidateModel,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `<problem_statement>\n${safeProblem}\n</problem_statement>`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: ANALYZER_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          thinkingConfig: { thinkingLevel },
          abortSignal: attemptAbort.signal,
        },
      });
      clearTimeout(timer);

      const rawText = response.text?.trim();
      if (!rawText) continue;
      const analysis: ProblemAnalysis = analysisSchema.parse(
        JSON.parse(rawText),
      );
      return Response.json(
        { analysis, model: candidateModel },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (err) {
      clearTimeout(timer);
      const status = extractStatus(err);
      if (status === 429) sawRateLimit = true;
      if (status === 401 || status === 403) {
        authError = true;
        break;
      }
    }
  }

  if (authError) {
    return Response.json(
      { error: "The Gemini API key was rejected. Please check your key." },
      { status: 401 },
    );
  }

  return Response.json(
    {
      error: sawRateLimit
        ? "Gemini quota rate limit reached. Please wait a few seconds or enter your own API key."
        : "Unable to analyze this problem right now. Please try again.",
    },
    { status: sawRateLimit ? 429 : 502 },
  );
}
