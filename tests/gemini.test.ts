import { afterEach, expect, it, vi } from "vitest";
import { fresh } from "../src/lib/state";
import { tutor } from "../src/lib/tutor";

const hint =
  "If you discard the upper half here, how could the target still be in your remaining range?";
const partial = {
  classification: "PARTIAL_OR_INCORRECT",
  detectedMisconception: "reversed bounds",
  clarifyingQuestion: null,
  hintMessage: hint,
  redirectMessage: null,
  evidenceSummary: "",
  nextStepRecommendation: "",
  findings: [],
};
function simulate() {
  vi.stubEnv("GEMINI_API_KEY", "fixture");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  return {
    fetch,
    send: (prediction: unknown) =>
      fetch.mockResolvedValueOnce(
        Response.json({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(prediction) }] } },
          ],
        }),
      ),
  };
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("renders a model-generated hint, then assesses quoted learner evidence across turns", async () => {
  const m = simulate(),
    first = "I would discard the upper half.",
    last =
      "I corrected the bounds; the middle indices are 4, 6 and 5. Low moves to 5 and high to 5. Found at index 5 after 3 inspections.";
  m.send(partial);
  const a = await tutor(fresh(), first);
  expect(a.updatedState.messages.at(-1)).toMatchObject({
    text: hint,
    personalized: true,
  });
  const good = {
    checkpoint: "Boundary updates",
    status: "Demonstrated",
    quote: "Low moves to 5 and high to 5",
    observation: "You updated both bounds after comparing the middle values.",
  };
  const invented = {
    ...good,
    checkpoint: "Starting bounds",
    quote: "invented excerpt",
  };
  m.send({
    ...partial,
    classification: "CORRECT",
    findings: [good, invented, good],
    evidenceSummary:
      "You corrected the discarded half and tracked both boundary changes.",
    nextStepRecommendation:
      "Trace the two boundary changes again without a hint.",
  });
  const b = await tutor(a.updatedState, last);
  expect(b.updatedState).toMatchObject({
    review: [good],
    label: "Developing",
    evidenceExplanation:
      "You corrected the discarded half and tracked both boundary changes.",
    nextStep: "Trace the two boundary changes again without a hint.",
  });
  const request = JSON.parse(m.fetch.mock.calls[1][1].body);
  expect(request.contents[0].parts[0].text).toContain(first);
  expect(
    request.generationConfig.responseJsonSchema.properties.findings,
  ).toBeDefined();
});
it.each([
  "Could the final index be five?",
  "Is the target found at index 5?",
  "Look here: https://example.org",
  "What is low? What is high?",
])("replaces unsuitable model hint %s", async (hintMessage) => {
  const m = simulate();
  m.send({ ...partial, hintMessage });
  const r = await tutor(fresh(), "I scan the array");
  expect(r.updatedState.messages.at(-1)?.text).not.toBe(hintMessage);
  expect(r.updatedState.hintsUsed).toBe(1);
});
it("does not reuse conclusions with unsupported evidence", async () => {
  const m = simulate();
  m.send({
    ...partial,
    classification: "CORRECT",
    evidenceSummary: "A made-up trace.",
    nextStepRecommendation: "Study arrays.",
    findings: [
      {
        checkpoint: "Final index",
        status: "Demonstrated",
        quote: "never submitted",
        observation: "unsupported",
      },
    ],
  });
  const r = await tutor(fresh(), "my trace ends at index 5");
  expect(r.updatedState.review).toEqual([]);
  expect(r.updatedState.evidenceExplanation).not.toContain("made-up");
});
