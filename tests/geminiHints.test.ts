import { describe, expect, it } from "vitest";
import { analyzeProblemStatement } from "../src/lib/analyzer";
import {
  buildGeminiCoachContext,
  enhanceAnalysisWithGemini,
  getGeminiModelName,
  isGeminiEnabled,
} from "../src/lib/geminiHints";

describe("Midpoint + Gemini Hint Integration", () => {
  it("disables live external calls under Vitest unless explicitly opted in and falls back cleanly", async () => {
    expect(isGeminiEnabled()).toBe(false);
    expect(getGeminiModelName().length).toBeGreaterThan(3);

    const statement =
      "Given a rotated sorted list in Python, find the target index in O(log n) time.";
    const base = analyzeProblemStatement(statement, "python");
    const result = await enhanceAnalysisWithGemini(statement, "python", base);

    expect(result.model).toBe("Midpoint AI");
    expect(result.analysis).toEqual(base);
  });

  it("grounds Gemini coach prompts with language, unlocked hints, pointers, and learner draft", () => {
    const statement =
      "Given sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56], locate target 31.";
    const analysis = analyzeProblemStatement(statement, "cpp");
    const ctx = buildGeminiCoachContext(
      {
        message: "Why is my mid infinite looping?",
        chatMode: "check",
        requestKind: "check",
        problemStatement: statement,
        language: "cpp",
        hintsUnlocked: 2,
        workspace: {
          pointers: { Low: 0, Mid: 4, High: 8 },
          attempt: "while (low < high) { mid = (low + high) / 2; low = mid; }",
        },
      },
      analysis,
      "check",
    );

    expect(ctx).toContain("Language Focus: cpp");
    expect(ctx).toContain("Hints already unlocked by learner: 2 / 3");
    expect(ctx).toContain("Range Sketch Pointers: Low=0, Mid=4, High=8");
    expect(ctx).toContain("Learner Draft / Attempt:");
  });
});
