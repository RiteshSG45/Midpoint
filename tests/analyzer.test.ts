import { describe, expect, it } from "vitest";
import {
  analyzeProblemStatement,
  analyzeRequestSchema,
  PROBLEM_LIBRARY,
  SAMPLE_PROBLEMS,
} from "../src/lib/analyzer";
import { generateHintReply } from "../src/lib/hintEngine";
import { POST as analyzePost } from "../src/app/api/analyze/route";

describe("Midpoint In-House Multi-Language AI Problem Analyzer", () => {
  it("analyzes Python, Java, C++, and general problem statements into patterns, language tips, and 3 hints", () => {
    const py = analyzeProblemStatement(PROBLEM_LIBRARY[0].statement, "python");
    expect(py.pattern).toBe("Binary Search");
    expect(py.language).toBe("python");
    expect(py.languageTip).toContain("//");
    expect(py.hints).toHaveLength(3);

    const java = analyzeProblemStatement(PROBLEM_LIBRARY[4].statement, "java");
    expect(java.pattern).toContain("Stack");
    expect(java.language).toBe("java");
    expect(java.languageTip).toContain("ArrayDeque");

    const cpp = analyzeProblemStatement(PROBLEM_LIBRARY[6].statement, "cpp");
    expect(cpp.pattern).toBe("Binary Search");
    expect(cpp.language).toBe("cpp");
    expect(cpp.languageTip).toContain("size_t");

    const dpProb = analyzeProblemStatement(PROBLEM_LIBRARY[8].statement, "cpp");
    expect(dpProb.pattern).toBe("Dynamic Programming");

    expect(SAMPLE_PROBLEMS.length).toBeGreaterThanOrEqual(4);
    expect(PROBLEM_LIBRARY.length).toBeGreaterThanOrEqual(10);
  });

  it("catches Python floor-division, Java/C++ overflow, and size_t underflow in attempt checks", () => {
    const pyCheck = generateHintReply({
      message: "Check my attempt",
      chatMode: "check",
      requestKind: "check",
      language: "python",
      problemStatement: "In Python, find target in sorted list.",
      workspace: { attempt: "mid = (low + high) / 2" },
    });
    expect(pyCheck).toContain("Python floor division");

    const cppCheck = generateHintReply({
      message: "Check my attempt",
      chatMode: "check",
      requestKind: "check",
      language: "cpp",
      problemStatement: "In C++, binary search vector<int>.",
      workspace: { attempt: "size_t mid = (low + high) / 2; high = mid - 1;" },
    });
    expect(cppCheck).toContain("Overflow-safe midpoint");
    expect(cppCheck).toContain("Unsigned underflow risk");
  });

  it("handles POST /api/analyze with language parameter and validates input", async () => {
    expect(() =>
      analyzeRequestSchema.parse({ problemStatement: "short" }),
    ).toThrow();

    const okRes = await analyzePost(
      new Request("http://test/api/analyze", {
        method: "POST",
        body: JSON.stringify({
          language: "java",
          problemStatement:
            "Given an array of intervals, merge all overlapping intervals into non-overlapping ranges.",
        }),
      }),
    );
    expect(okRes.status).toBe(200);
    const okData = await okRes.json();
    expect(okData.model).toBe("Midpoint AI");
    expect(okData.analysis.language).toBe("java");
    expect(okData.analysis.hints).toHaveLength(3);
  });
});
