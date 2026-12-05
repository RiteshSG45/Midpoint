import { z } from "zod";
export {
  analyzeProblemStatement,
  type HintItem,
  type ProblemAnalysis,
} from "./hintEngine";

export const hintItemSchema = z
  .object({
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    label: z.string().min(2).max(60),
    text: z.string().min(8).max(480),
  })
  .strict();

export const analysisSchema = z
  .object({
    title: z.string().min(2).max(90),
    pattern: z.string().min(2).max(60),
    difficulty: z.enum(["Foundational", "Intermediate", "Advanced"]),
    summary: z.string().min(8).max(360),
    constraints: z.array(z.string().min(3).max(200)).min(2).max(4),
    edgeCases: z.array(z.string().min(3).max(200)).min(2).max(4),
    hints: z.array(hintItemSchema).length(3),
    guidingQuestions: z.array(z.string().min(5).max(220)).min(2).max(3),
  })
  .strict();

export const analyzeRequestSchema = z
  .object({
    problemStatement: z.string().trim().min(10).max(8000),
  })
  .strict();

export interface SampleProblem {
  id: string;
  label: string;
  statement: string;
}

export const SAMPLE_PROBLEMS: SampleProblem[] = [
  {
    id: "binary-search",
    label: "Binary Search (31)",
    statement:
      "Given a 0-indexed sorted array of distinct integers [3, 8, 12, 17, 23, 31, 38, 42, 56] and a target integer 31, find the index where 31 is located in O(log n) time and O(1) auxiliary space, or return -1 if it is absent.",
  },
  {
    id: "two-sum",
    label: "Two Sum",
    statement:
      "Given an array of integers nums and an integer target, return the two distinct 0-based indices i and j such that nums[i] + nums[j] == target. You may assume each input has at most one valid pair, and you should aim for better than O(n^2) time complexity.",
  },
  {
    id: "longest-substring",
    label: "Longest Unique Substring",
    statement:
      "Given a string s, find the length of the longest contiguous substring that contains no duplicate characters.",
  },
  {
    id: "valid-brackets",
    label: "Valid Brackets",
    statement:
      "Given a string s consisting only of '(', ')', '{', '}', '[' and ']', determine whether every opening bracket is closed by the same bracket type in the correct nested order.",
  },
  {
    id: "stock-profit",
    label: "Best Stock Profit",
    statement:
      "Given an array prices where prices[i] is the price of a stock on day i, find the maximum profit you can achieve from one buy followed by one later sell (or 0 if no profit is possible).",
  },
];
