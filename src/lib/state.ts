export interface Finding {
  checkpoint: string;
  status: "Demonstrated" | "Needs review";
  quote: string;
  observation: string;
}
export function fresh() {
  return {
    runId: crypto.randomUUID(),
    turnCount: 0,
    hintsUsed: 0,
    clarificationUsed: false,
    isComplete: false,
    solutionRevealed: false,
    label: "",
    evidenceExplanation: "",
    nextStep: "",
    review: [] as Finding[],
    messages: [] as {
      role: string;
      text: string;
      badge: string;
      personalized?: boolean;
    }[],
  };
}
export type State = ReturnType<typeof fresh>;
export const categories = [
  "CORRECT",
  "MISSING_INFO",
  "PARTIAL_OR_INCORRECT",
  "SHOW_SOLUTION_REQUEST",
  "OFF_TOPIC",
  "PROMPT_INJECTION",
] as const;
export type Category = (typeof categories)[number];
export function advance(
  previous: State,
  input: string,
  category: Category,
  gap: string | null,
) {
  if (previous.isComplete || previous.turnCount >= 3)
    throw Error("Run complete");
  const s = {
    ...previous,
    turnCount: previous.turnCount + 1,
    messages: [...previous.messages],
  };
  let action: string, badge: string, line: string;
  if (category === "CORRECT") {
    action = "COMPLETE_CORRECT";
    badge = "Trace verified";
    line = "Your trace is complete.";
    s.label = s.hintsUsed ? "Developing" : "Demonstrated Understanding";
    s.evidenceExplanation =
      "Your explanation tracked the middle indices, narrowed both bounds, and identified the final index and inspection count.";
    s.nextStep = s.hintsUsed
      ? "Repeat this trace independently and explain both boundary changes."
      : "Explain why each comparison safely eliminates part of the sorted range.";
  } else if (category === "SHOW_SOLUTION_REQUEST" || s.turnCount === 3) {
    action = "REVEAL_SOLUTION";
    badge = "Worked solution";
    line = "Follow the three comparisons in the worked trace below.";
    s.label = "Getting Started";
    s.solutionRevealed = true;
    s.evidenceExplanation =
      category === "SHOW_SOLUTION_REQUEST"
        ? "You requested the worked solution before completing the trace."
        : gap === "linear"
          ? "Your explanation followed individual elements without narrowing the search range."
          : "The three submissions did not establish a complete sequence of middle indices, boundary changes and inspections.";
    s.nextStep =
      gap === "linear"
        ? "Repeat the first comparison and describe which half you can discard."
        : "Rebuild the trace with one row for each inspected middle element.";
  } else if (category === "PROMPT_INJECTION" || category === "OFF_TOPIC") {
    action = "REDIRECT";
    badge = "Redirect";
    line = "Please share your explanation of this practice problem.";
  } else if (category === "MISSING_INFO" && s.turnCount === 1) {
    action = "CLARIFY";
    badge = "Clarifying question";
    line = "Could you describe what you tried in a little more detail?";
    s.clarificationUsed = true;
  } else {
    s.hintsUsed++;
    action = "HINT_" + s.hintsUsed;
    badge = "Hint " + s.hintsUsed + " of 2";
    line =
      s.hintsUsed === 2
        ? "After comparing the first middle value with 31, which bound should move past the middle?"
        : gap === "linear"
          ? "Instead of checking each item in order, which index sits halfway between 0 and 8?"
          : "With low at 0 and high at 8, what is the middle index and how does its value compare with 31?";
  }
  s.isComplete = Boolean(s.label);
  s.messages.push(
    {
      role: "learner",
      text: input || "(Empty submission)",
      badge: "Your explanation",
    },
    { role: "tutor", text: line, badge },
  );
  return { updatedState: s, action };
}
