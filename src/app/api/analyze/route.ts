import {
  analyzeProblemStatement,
  analyzeRequestSchema,
  analysisSchema,
} from "../../../lib/analyzer";
import { enhanceAnalysisWithGemini } from "../../../lib/geminiHints";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitResponse,
  readJsonBodyWithLimit,
  sanitizeLearnerInput,
} from "../../../lib/security";

export async function POST(req: Request) {
  const rate = checkRateLimit("analyze", getClientIdentifier(req), 30, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(
      "Too many analysis requests. Please wait a few seconds.",
      rate.retryAfterSeconds,
    );
  }

  const parsed = await readJsonBodyWithLimit(
    req,
    analyzeRequestSchema,
    32000,
    "Please enter a valid problem statement (at least 10 characters).",
    "Problem statement is too long.",
  );
  if ("errorResponse" in parsed) return parsed.errorResponse;

  const cleanStatement = sanitizeLearnerInput(parsed.data.problemStatement);
  const baseAnalysis = analysisSchema.parse(
    analyzeProblemStatement(cleanStatement, parsed.data.language),
  );

  const { analysis, model, cached } = await enhanceAnalysisWithGemini(
    cleanStatement,
    parsed.data.language,
    baseAnalysis,
    req.signal,
  );

  return Response.json(
    { analysis: analysisSchema.parse(analysis), model, cached },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Midpoint-Cache": cached ? "HIT" : "MISS",
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    },
  );
}
