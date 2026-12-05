import { describe, it, expect, vi, afterEach } from "vitest";
import {
  newNotebook,
  describeNotebook,
  parseNotebook,
  notebookDifferences,
} from "../src/lib/notebook";
import { fresh } from "../src/lib/state";
import { tutor } from "../src/lib/tutor";
const complete = () => ({
  rows: [
    ["0", "8", "4", "23"],
    ["5", "8", "6", "38"],
    ["5", "5", "5", "31"],
  ],
  index: "5",
  count: "3",
});
afterEach(() => vi.unstubAllEnvs());
describe("Trace notebook", () => {
  it("keeps empty drafts neutral", () =>
    expect(describeNotebook(newNotebook())).toBe(""));
  it("preserves zero and blanks when editing", () => {
    const b = newNotebook();
    b.rows[0][0] = "0";
    expect(parseNotebook(describeNotebook(b))).toEqual(b);
  });
  it("recognizes the complete trace offline", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect(
      (await tutor(fresh(), describeNotebook(complete()))).updatedState.label,
    ).toBe("Demonstrated Understanding");
  });
  it("identifies the precise mismatch for review after completion", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const b = complete();
    b.rows[1][2] = "7";
    expect(notebookDifferences(b)).toEqual(["Comparison 2: mid 7 → 6."]);
    const { updatedState, meta } = await tutor(fresh(), describeNotebook(b));
    expect(meta.actionTaken).toBe("HINT_1");
    expect(updatedState.messages.at(-1)?.text).not.toContain("7 → 6");
    expect(
      (await tutor(updatedState, describeNotebook(complete()))).updatedState
        .label,
    ).toBe("Developing");
  });
  it("identifies extra inspections even after a valid prefix", () => {
    const b = complete();
    b.rows.push(["5", "5", "5", "31"]);
    expect(notebookDifferences(b)).toContain(
      "Your trace continues after the target is found.",
    );
  });
  it("keeps unstructured messages outside the notebook parser", () =>
    expect(parseNotebook("Show me the answer")).toBeNull());
});

it("coaches the first mismatched field without revealing the reference and cites it after three attempts", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  const b = complete();
  b.rows[1][2] = "7";
  const text = describeNotebook(b);
  const first = await tutor(fresh(), text);
  expect(first.updatedState.messages.at(-1)?.text).toContain("Comparison 2");
  expect(first.meta.detectedMisconception).toBe("mid");
  const second = await tutor(first.updatedState, text);
  expect(second.updatedState.messages.at(-1)?.text).toContain("round down");
  const third = await tutor(second.updatedState, text);
  expect(third.updatedState.evidenceExplanation).toContain(
    "mid at comparison 2",
  );
});
