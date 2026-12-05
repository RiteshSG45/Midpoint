import { trace } from "./card";

export const fields = ["Low", "High", "Mid", "Value"] as const;
export const blankRow = () => ["", "", "", ""];
export const newNotebook = () => ({ rows: [blankRow()], index: "", count: "" });
export type Notebook = ReturnType<typeof newNotebook>;

export function describeNotebook(book: Notebook) {
  if (
    !book.index &&
    !book.count &&
    book.rows.every((row) => row.every((v) => v === ""))
  )
    return "";
  return [
    "My trace (low | high | mid | value)",
    ...book.rows.map((row) => row.map((v) => v || "?").join(" | ")),
    "Found at index: " + (book.index || "?"),
    "Inspections: " + (book.count || "?"),
  ].join("\n");
}
export function notebookDifferences(book: Notebook) {
  const items: string[] = [];
  trace.forEach((expected, i) => {
    const row = book.rows[i];
    if (!row || row.every((v) => v === "")) {
      items.push("Comparison " + (i + 1) + " was left blank.");
      return;
    }
    const differences = fields.flatMap((field, j) =>
      row[j] !== "" && Number(row[j]) === expected[j]
        ? []
        : [
            field.toLowerCase() +
              " " +
              (row[j] || "blank") +
              " → " +
              expected[j],
          ],
    );
    if (differences.length)
      items.push("Comparison " + (i + 1) + ": " + differences.join(", ") + ".");
  });
  if (book.rows.length > trace.length)
    items.push("Your trace continues after the target is found.");
  if (book.index === "" || Number(book.index) !== trace.at(-1)![2])
    items.push(
      "Final index: " +
        (book.index || "blank") +
        " → " +
        trace.at(-1)![2] +
        ".",
    );
  if (book.count === "" || Number(book.count) !== trace.length)
    items.push(
      "Inspections: " + (book.count || "blank") + " → " + trace.length + ".",
    );
  return items;
}
// Only recognize the exact notebook format. Free-form prose follows normal classification.
export function parseNotebook(text: string): Notebook | null {
  const lines = text.split("\n");
  if (
    lines[0] !== "My trace (low | high | mid | value)" ||
    lines.length < 4 ||
    lines.length > 12
  )
    return null;
  const value = /^(?:-?\d{1,3}|\?)$/;
  const rows = lines.slice(1, -2).map((line) => line.split(" | "));
  const index = lines.at(-2)?.match(/^Found at index: (-?\d{1,3}|\?)$/)?.[1];
  const count = lines.at(-1)?.match(/^Inspections: (-?\d{1,3}|\?)$/)?.[1];
  if (
    !index ||
    !count ||
    rows.some((row) => row.length !== 4 || row.some((v) => !value.test(v)))
  )
    return null;
  const decode = (v: string) => (v === "?" ? "" : v);
  return {
    rows: rows.map((row) => row.map(decode)),
    index: decode(index),
    count: decode(count),
  };
}

// Locate the first gap without exposing the reference values in a live hint.
export function firstNotebookGap(book: Notebook) {
  for (const [i, expected] of trace.entries()) {
    const row = book.rows[i];
    if (!row || row.every((v) => !v))
      return { part: "comparison", step: i + 1 };
    for (const [j, field] of fields.entries()) {
      if (row[j] === "" || Number(row[j]) !== expected[j])
        return { part: field.toLowerCase(), step: i + 1 };
    }
  }
  if (book.rows.length > trace.length)
    return { part: "termination", step: trace.length };
  if (!book.index || Number(book.index) !== trace.at(-1)![2])
    return { part: "final index", step: trace.length };
  if (!book.count || Number(book.count) !== trace.length)
    return { part: "inspection count", step: trace.length };
  return null;
}
export function notebookCoaching(part: string, step: number, level: number) {
  const questions: Record<string, [string, string]> = {
    comparison: [
      "What comparison would you record next?",
      "Use the remaining bounds to identify the next middle element.",
    ],
    low: [
      "What should the lower bound be at this step?",
      "Check whether the previous comparison discards the lower half. At the start, use the first index.",
    ],
    high: [
      "What should the upper bound be at this step?",
      "Check whether the previous comparison discards the upper half. At the start, use the last index.",
    ],
    mid: [
      "How did you choose the middle index for these bounds?",
      "Average the two bounds and round down.",
    ],
    value: [
      "Which array value is stored at your middle index?",
      "Read the value above that index in the practice array.",
    ],
    termination: [
      "Where did your trace first reach the target?",
      "Stop inspecting elements once the middle value equals the target.",
    ],
    "final index": [
      "Which inspection located the target?",
      "Use the index of the matching element as the final position.",
    ],
    "inspection count": [
      "How many middle elements did your trace inspect?",
      "Count one inspection for every comparison you made.",
    ],
  };
  return "Comparison " + step + " · " + questions[part][level - 1];
}
