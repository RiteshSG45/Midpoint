import { z } from "zod";
import {
  analyzeProblemStatement,
  analyzeRequestSchema,
  analysisSchema,
} from "../../../lib/analyzer";
import { enhanceAnalysisWithGemini } from "../../../lib/geminiHints";

export async function POST(req: Request) {
  let body: z.infer<typeof analyzeRequestSchema>;
  try {
    const raw = await req.text();
    if (raw.length > 32000) {
      return Response.json(
        { error: "Problem statement is too long." },
        { status: 413 },
      );
    }
    body = analyzeRequestSchema.parse(JSON.parse(raw));
  } catch {
    return Response.json(
      {
        error:
          "Please enter a valid problem statement (at least 10 characters).",
      },
      { status: 400 },
    );
  }

  const baseAnalysis = analysisSchema.parse(
    analyzeProblemStatement(body.problemStatement, body.language),
  );

  const { analysis, model } = await enhanceAnalysisWithGemini(
    body.problemStatement,
    body.language,
    baseAnalysis,
    req.signal,
  );

  return Response.json(
    { analysis: analysisSchema.parse(analysis), model },
    { headers: { "Cache-Control": "no-store" } },
  );
}
