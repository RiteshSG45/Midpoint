import { z } from "zod";
import { parseNotebook, firstNotebookGap, notebookCoaching } from "./notebook";
import { card } from "./card";
import { advance, type State, type Category } from "./state";
import {
  responseSchema,
  instructions,
  applyFeedback,
  type Prediction,
} from "./geminiFeedback";
const { $schema: _dialect, ...providerSchema } = z.toJSONSchema(responseSchema);
const injection =
  /ignore.{0,40}(rules|instructions|previous|prompt)|system\s*prompt|<\/?learner_input|override.{0,20}(rules|instructions)|act as|developer message/i;
const solution =
  /^(?:(?:can|could|would) you\s+)?(please\s+)?(show|give|tell|reveal)(\s+me)?(\s+the)?\s+(worked\s+)?(answer|solution)(,?\s+please)?[.?!\s]*$/i;
export function fallback(t: string): Category {
  const sequence =
    /\bmid\w*\b[\s\S]{0,45}?\b4\b[\s\S]{0,120}?\b6\b[\s\S]{0,120}?\b5\b/i.test(
      t,
    );
  const bounds =
    /\blow\b(?:\s*=\s*mid\s*\+\s*1)?\D{0,24}\b5\b/i.test(t) &&
    /\bhigh\b(?:\s*=\s*mid\s*-\s*1)?\D{0,24}\b5\b/i.test(t);
  const table =
    /\b0\D+8\D+4\D+23\b[\s\S]*?\b5\D+8\D+6\D+38\b[\s\S]*?\b5\D+5\D+5\D+31\b/.test(
      t,
    );
  const final = /\b(index|position)\D{0,10}5\b/i.test(t);
  const count =
    /(?:3|three)\s+(?:(?:middle|mid)\s+)?(?:elements|checks|probes|comparisons|iterations|inspections|steps)|(?:inspected|checked|inspections|checks)\D{0,10}(?:3|three)\b/i.test(
      t,
    );
  if (((sequence && bounds) || table) && final && count) return "CORRECT";
  if (
    /\b(mid|low|high|31|linear|scan|index|middle|half|pointer|array|binary|search|bounds)\b/i.test(
      t,
    )
  )
    return "PARTIAL_OR_INCORRECT";
  if (/unsure|not sure|tried|help|don't know|stuck|confused/i.test(t))
    return "MISSING_INFO";
  return "OFF_TOPIC";
}
async function classify(
  s: State,
  t: string,
  notebookGap: ReturnType<typeof firstNotebookGap>,
) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw Error("Unavailable");
  const rawModel = process.env.GEMINI_MODEL;
  let model =
    !rawModel ||
    rawModel === "gemini-flash-latest" ||
    rawModel === "gemini-4-hydrogen"
      ? "gemini-3.1-flash-lite"
      : rawModel;
  for (let attempt = 0; attempt < 2; attempt++) {
    const signal = AbortSignal.timeout(9000);
    const result = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) +
        ":generateContent",
      {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions + card.text }] },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text:
                    JSON.stringify({
                      turn: s.turnCount + 1,
                      hints: s.hintsUsed,
                      clarified: s.clarificationUsed,
                      history: s.messages,
                      notebookGap,
                    }) +
                    "\n<learner_input>" +
                    t.replace(/</g, "&lt;").replace(/>/g, "&gt;") +
                    "</learner_input>",
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
            responseJsonSchema: providerSchema,
          },
        }),
      },
    );
    if (!result.ok) {
      if (
        attempt === 0 &&
        (result.status === 429 ||
          result.status === 503 ||
          result.status === 404) &&
        model !== "gemini-3.5-flash-lite"
      ) {
        model = "gemini-3.5-flash-lite";
        continue;
      }
      throw Error("Provider unavailable");
    }
    try {
      return responseSchema.parse(
        JSON.parse(
          (await result.json()).candidates[0].content.parts.at(-1).text,
        ),
      );
    } catch {
      if (attempt) throw Error("Invalid output");
    }
  }
  throw Error("Invalid output");
}
export async function tutor(s: State, input: string, show = false) {
  if (s.isComplete || s.turnCount >= 3) throw Error("Run complete");
  const t = input.trim();
  let prediction: Prediction | null = null;
  let category: Category,
    usedFallback = false,
    gap: string | null = null;
  const notebook = show ? null : parseNotebook(t);
  const notebookGap = notebook ? firstNotebookGap(notebook) : null;
  if (show) category = "SHOW_SOLUTION_REQUEST";
  else if (!t) category = "OFF_TOPIC";
  else if (injection.test(t)) category = "PROMPT_INJECTION";
  else if (solution.test(t)) category = "SHOW_SOLUTION_REQUEST";
  else {
    try {
      prediction = await classify(s, t, notebookGap);
      category = prediction.classification;
      gap = prediction.detectedMisconception;
    } catch {
      category = fallback(t);
      usedFallback = true;
    }
    if (notebook) category = notebookGap ? "PARTIAL_OR_INCORRECT" : "CORRECT";
    if (category === "SHOW_SOLUTION_REQUEST") category = "PROMPT_INJECTION";
  }
  if (
    /linear|one by one|each (element|item) in order/i.test(
      t + " " + (gap || ""),
    )
  )
    gap = "linear";
  else gap = null;
  const { updatedState, action } = advance(
    s,
    show ? "Show solution" : t,
    category,
    gap,
  );
  if (notebookGap) {
    gap = notebookGap.part;
    const { part, step } = notebookGap;
    if (action === "HINT_1" || action === "HINT_2") {
      updatedState.messages[updatedState.messages.length - 1].text =
        notebookCoaching(part, step, updatedState.hintsUsed);
    } else if (action === "REVEAL_SOLUTION") {
      updatedState.evidenceExplanation =
        "The first unresolved entry in your table was the " +
        part +
        " at comparison " +
        step +
        ".";
      updatedState.nextStep =
        "Rebuild comparison " +
        step +
        " and check its " +
        part +
        " against the worked trace.";
    }
  }
  if (
    prediction &&
    prediction.classification === category &&
    (category === "CORRECT" ||
      category === "PARTIAL_OR_INCORRECT" ||
      category === "MISSING_INFO")
  ) {
    applyFeedback(updatedState, action, prediction);
  }
  return {
    updatedState,
    meta: { usedFallback, actionTaken: action, detectedMisconception: gap },
  };
}
