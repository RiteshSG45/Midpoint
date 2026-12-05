import { z } from "zod";
import {
  analyzeProblemStatement,
  analyzeRequestSchema,
  analysisSchema,
} from "../../../lib/analyzer";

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

  const analysis = analysisSchema.parse(
    analyzeProblemStatement(body.problemStatement, body.language),
  );

  return Response.json(
    { analysis, model: "Midpoint AI" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
