import { describe, expect, it } from "vitest";
import { chatRequestSchema, runMidpointHintCoach } from "../src/lib/aiCoach";
import { generateHintReply } from "../src/lib/hintEngine";
import { POST as chatPost } from "../src/app/api/chat/route";

describe("Midpoint In-House AI Hint Coach", () => {
  it("refuses full-solution requests and returns a tailored hint instead", () => {
    const reply = generateHintReply({
      message: "Just give me the full JavaScript solution code for Two Sum",
      chatMode: "guide",
      requestKind: "chat",
      problemStatement:
        "Given an array nums and target, return two distinct indices whose values sum to target.",
      hintsUnlocked: 1,
    });

    expect(reply).toContain("don’t give full solutions");
    expect(reply).toContain("Hint 02");
  });

  it("inspects learner attempts, nested loops, and Range Sketch pointers with targeted hints", () => {
    const pointerReply = generateHintReply({
      message: "Check my pointers",
      chatMode: "check",
      requestKind: "check",
      problemStatement:
        "Given sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56], find target 31.",
      workspace: {
        pointers: { Low: 0, Mid: 3, High: 8 },
      },
    });
    expect(pointerReply).toContain("Midpoint check");
    expect(pointerReply).toContain("isn't the midpoint");

    const codeReply = generateHintReply({
      message: "Check my draft",
      chatMode: "check",
      requestKind: "check",
      problemStatement:
        "Given sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56], find 31.",
      workspace: {
        attempt:
          "while (low <= high) { let mid = (low + high) / 2; low = mid; }",
      },
    });
    expect(codeReply).toContain("Math.floor");
    expect(codeReply).toContain("Infinite loop trap");
  });

  it("streams hint responses from POST /api/chat without any external API key", async () => {
    expect(() =>
      chatRequestSchema.parse({ message: "  ", chatMode: "guide" }),
    ).toThrow();

    const result = runMidpointHintCoach({
      message: "What edge cases should I test?",
      chatMode: "guide",
      requestKind: "chat",
      problemStatement:
        "Given a string s of brackets '()[]{}', check if it is valid.",
      hintsUnlocked: 0,
    });
    expect(result.reply).toContain("Edge Cases");

    const res = await chatPost(
      new Request("http://test/api/chat", {
        method: "POST",
        body: JSON.stringify({
          message: "Give me a hint",
          chatMode: "guide",
          problemStatement: "Given a string s of brackets, check if valid.",
        }),
      }),
    );
    expect(res.status).toBe(200);
    const streamText = await res.text();
    expect(streamText).toContain('"model":"Midpoint AI"');
    expect(streamText).toContain('"type":"done"');
  });
});
