import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ANALYZER_SYSTEM_INSTRUCTION,
  analysisSchema,
  analyzeRequestSchema,
  SAMPLE_PROBLEMS,
} from "../src/lib/analyzer";
import { POST as analyzePost } from "../src/app/api/analyze/route";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("AI Problem Analyzer", () => {
  it("validates problem statement input and structured hint schema", () => {
    expect(() =>
      analyzeRequestSchema.parse({ problemStatement: "too short" }),
    ).toThrow();
    expect(
      analyzeRequestSchema.parse({
        problemStatement: "Given an array of integers, find two indices summing to target.",
      }).problemStatement,
    ).toContain("Given an array");

    const parsed = analysisSchema.parse({
      title: "Two Sum Pair Lookup",
      pattern: "Hash Map",
      difficulty: "Foundational",
      summary: "Find two distinct indices whose values add up to target.",
      constraints: ["Use distinct indices", "Aim for better than O(n^2)"],
      edgeCases: ["Negative numbers", "Duplicate values that sum to target"],
      hints: [
        { level: 1, label: "Intuition", text: "Notice what partner value each number needs." },
        { level: 2, label: "Core Move", text: "Remember previously seen values and their indices." },
        { level: 3, label: "Edge Check", text: "Check before inserting so an index never pairs with itself." },
      ],
      guidingQuestions: [
        "If the current number is x, what value completes target?",
        "Why does checking the map before inserting prevent self-pairing?",
      ],
    });
    expect(parsed.hints).toHaveLength(3);
  });

  it("enforces hint-only policy in system instruction and provides curated samples", () => {
    expect(ANALYZER_SYSTEM_INSTRUCTION).toContain("NEVER reveal the complete solution");
    expect(SAMPLE_PROBLEMS.length).toBeGreaterThanOrEqual(4);
    for (const s of SAMPLE_PROBLEMS) {
      expect(s.statement.length).toBeGreaterThanOrEqual(20);
    }
  });

  it("returns 503 when GEMINI_API_KEY is missing and 400 on invalid input", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const noKeyRes = await analyzePost(
      new Request("http://test/api/analyze", {
        method: "POST",
        body: JSON.stringify({
          problemStatement: "Find the missing number in an array of size n.",
        }),
      }),
    );
    expect(noKeyRes.status).toBe(503);

    vi.stubEnv("GEMINI_API_KEY", "fixture-key");
    const badRes = await analyzePost(
      new Request("http://test/api/analyze", {
        method: "POST",
        body: JSON.stringify({ problemStatement: "hi" }),
      }),
    );
    expect(badRes.status).toBe(400);
  });
});
