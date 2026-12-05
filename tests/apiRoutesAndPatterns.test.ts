import { afterEach, describe, expect, it } from "vitest";
import { POST as analyzePost } from "../src/app/api/analyze/route";
import { POST as chatPost } from "../src/app/api/chat/route";
import { POST as tutorPost } from "../src/app/api/tutor/route";
import { analyzeProblemStatement } from "../src/lib/analyzer";
import { clearAnalysisCacheForTest } from "../src/lib/geminiHints";
import {
  detectSpoilerCode,
  readJsonBodyWithLimit,
  resetRateLimitsForTest,
} from "../src/lib/security";
import { z } from "zod";

describe("Algorithm Pattern Coverage, Spoiler Guard & API Route Hardening", () => {
  afterEach(() => {
    delete process.env.MIDPOINT_TEST_RATELIMIT;
    resetRateLimitsForTest();
    clearAnalysisCacheForTest();
  });

  it("classifies major algorithmic patterns accurately across languages", () => {
    expect(
      analyzeProblemStatement(
        "Given a string s, find the longest substring without repeating characters using a sliding window.",
      ).pattern,
    ).toBe("Sliding Window");

    expect(
      analyzeProblemStatement(
        "Find the shortest path in an unweighted graph using BFS queue level traversal.",
      ).pattern,
    ).toBe("Breadth-First Search (Queue)");

    expect(
      analyzeProblemStatement(
        "Given coins and an integer amount, compute the minimum number of coins via dynamic programming.",
        "cpp",
      ).pattern,
    ).toBe("Dynamic Programming");

    expect(
      analyzeProblemStatement(
        "Given sorted heights, use two pointers to maximize container water.",
        "java",
      ).pattern,
    ).toBe("Two Pointers");
  });

  it("detects long full-solution code dumps as spoilers while allowing tiny inline hints", () => {
    const safeHint =
      "Use a single variable (`high = mid - 1`) after confirming `arr[mid] > target`.";
    expect(detectSpoilerCode(safeHint)).toBe(false);

    const leakedPythonSolution = [
      "```python",
      "def binary_search(nums, target):",
      "    low, high = 0, len(nums) - 1",
      "    while low <= high:",
      "        mid = (low + high) // 2",
      "        if nums[mid] == target:",
      "            return mid",
      "        elif nums[mid] < target:",
      "            low = mid + 1",
      "        else:",
      "            high = mid - 1",
      "    return -1",
      "```",
    ].join("\n");
    expect(detectSpoilerCode(leakedPythonSolution)).toBe(true);
  });

  it("enforces payload size limits (413) and malformed JSON validation (400)", async () => {
    const schema = z.object({ message: z.string().min(1) });
    const tooLarge = await readJsonBodyWithLimit(
      new Request("http://test/api", {
        method: "POST",
        body: JSON.stringify({ message: "x".repeat(500) }),
      }),
      schema,
      100,
      "Invalid payload",
      "Payload too large",
    );
    expect("errorResponse" in tooLarge).toBe(true);
    if ("errorResponse" in tooLarge) {
      expect(tooLarge.errorResponse.status).toBe(413);
    }

    const malformed = await readJsonBodyWithLimit(
      new Request("http://test/api", {
        method: "POST",
        body: "{bad json",
      }),
      schema,
      1000,
      "Invalid payload",
    );
    expect("errorResponse" in malformed).toBe(true);
    if ("errorResponse" in malformed) {
      expect(malformed.errorResponse.status).toBe(400);
    }
  });

  it("sets cache headers, enforces rate limits (429), and rejects tampered /api/tutor signatures", async () => {
    const analyzeRes = await analyzePost(
      new Request("http://test/api/analyze", {
        method: "POST",
        body: JSON.stringify({
          language: "python",
          problemStatement:
            "Given a sorted Python array, locate the first position of target in O(log n) time.",
        }),
      }),
    );
    expect(analyzeRes.status).toBe(200);
    expect(analyzeRes.headers.get("X-Midpoint-Cache")).toBe("MISS");

    const invalidTutor = await tutorPost(
      new Request("http://test/api/tutor", {
        method: "POST",
        body: JSON.stringify({
          requestType: "MESSAGE",
          userInput: "Check index 4",
          sessionState: { turnCount: 1, isComplete: false },
          signature: "0".repeat(64),
        }),
      }),
    );
    expect(invalidTutor.status).toBe(400);

    process.env.MIDPOINT_TEST_RATELIMIT = "1";
    let blockedStatus = 200;
    for (let i = 0; i < 47; i++) {
      const r = await chatPost(
        new Request("http://test/api/chat", {
          method: "POST",
          headers: { "x-forwarded-for": "9.8.7.6" },
          body: JSON.stringify({ message: "invalid", chatMode: "guide" }),
        }),
      );
      if (r.status === 429) {
        blockedStatus = r.status;
        expect(r.headers.get("Retry-After")).toBeTruthy();
        break;
      }
    }
    expect(blockedStatus).toBe(429);
  });
});
