import { describe, expect, it } from "vitest";
import {
  analyzeProblemStatement,
  analyzeRequestSchema,
  SAMPLE_PROBLEMS,
} from "../src/lib/analyzer";
import { POST as analyzePost } from "../src/app/api/analyze/route";

describe("Midpoint In-House AI Problem Analyzer", () => {
  it("analyzes diverse problem statements into patterns, edge cases, and 3 progressive hints without Gemini", () => {
    const bs = analyzeProblemStatement(SAMPLE_PROBLEMS[0].statement);
    expect(bs.pattern).toBe("Binary Search");
    expect(bs.hints).toHaveLength(3);
    expect(bs.hints[0].text).toContain("index 4");

    const twoSum = analyzeProblemStatement(SAMPLE_PROBLEMS[1].statement);
    expect(twoSum.pattern).toBe("Hash Map Lookup");
    expect(twoSum.hints[2].text).toContain("BEFORE");

    const windowProb = analyzeProblemStatement(SAMPLE_PROBLEMS[2].statement);
    expect(windowProb.pattern).toBe("Sliding Window");

    const stackProb = analyzeProblemStatement(SAMPLE_PROBLEMS[3].statement);
    expect(stackProb.pattern).toContain("Stack");

    const stockProb = analyzeProblemStatement(SAMPLE_PROBLEMS[4].statement);
    expect(stockProb.pattern).toContain("Greedy");

    const dpProb = analyzeProblemStatement(
      "You are climbing stairs. Given n steps, find how many ways you can climb stairs taking 1 or 2 steps.",
    );
    expect(dpProb.pattern).toBe("Dynamic Programming");

    const customProb = analyzeProblemStatement(
      "Given a custom grid of widgets, determine a clean way to balance their weights.",
    );
    expect(customProb.hints).toHaveLength(3);
    expect(customProb.edgeCases.length).toBeGreaterThanOrEqual(2);
  });

  it("handles POST /api/analyze directly with zero API key and validates input", async () => {
    expect(() =>
      analyzeRequestSchema.parse({ problemStatement: "short" }),
    ).toThrow();

    const okRes = await analyzePost(
      new Request("http://test/api/analyze", {
        method: "POST",
        body: JSON.stringify({
          problemStatement:
            "Given an array of intervals, merge all overlapping intervals into non-overlapping ranges.",
        }),
      }),
    );
    expect(okRes.status).toBe(200);
    const okData = await okRes.json();
    expect(okData.model).toBe("Midpoint AI");
    expect(okData.analysis.hints).toHaveLength(3);

    const badRes = await analyzePost(
      new Request("http://test/api/analyze", {
        method: "POST",
        body: JSON.stringify({ problemStatement: "hi" }),
      }),
    );
    expect(badRes.status).toBe(400);
  });
});
