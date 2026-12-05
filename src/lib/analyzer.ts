import { z } from "zod";
import type { LanguageId } from "./hintEngine";
export {
  analyzeProblemStatement,
  type HintItem,
  type LanguageId,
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
    language: z.enum(["general", "python", "java", "cpp", "javascript"]),
    difficulty: z.enum(["Foundational", "Intermediate", "Advanced"]),
    summary: z.string().min(8).max(360),
    constraints: z.array(z.string().min(3).max(200)).min(2).max(4),
    edgeCases: z.array(z.string().min(3).max(200)).min(2).max(4),
    languageTip: z.string().min(8).max(320),
    hints: z.array(hintItemSchema).length(3),
    guidingQuestions: z.array(z.string().min(5).max(220)).min(2).max(3),
  })
  .strict();

export const analyzeRequestSchema = z
  .object({
    problemStatement: z.string().trim().min(10).max(8000),
    language: z
      .enum(["general", "python", "java", "cpp", "javascript"])
      .optional(),
  })
  .strict();

export type TrackId = "python" | "java" | "cpp" | "dsa";

export interface LibraryProblem {
  id: string;
  track: TrackId;
  language: LanguageId;
  label: string;
  tag: string;
  statement: string;
}

export const PROBLEM_LIBRARY: LibraryProblem[] = [
  // Python Track
  {
    id: "py-rotated-bs",
    track: "python",
    language: "python",
    label: "Rotated Sorted List",
    tag: "Python · Binary Search",
    statement:
      "In Python, given a rotated sorted list of distinct integers nums and target, return the index of target in O(log n) time without sorting the list again.",
  },
  {
    id: "py-unique-substring",
    track: "python",
    language: "python",
    label: "Longest Unique Substring",
    tag: "Python · Sliding Window",
    statement:
      "In Python, given a string s, find the length of the longest contiguous substring that contains no repeating characters in O(n) time.",
  },
  {
    id: "py-two-sum-dict",
    track: "python",
    language: "python",
    label: "Two Sum with Dict",
    tag: "Python · Hash Map",
    statement:
      "In Python, given a list nums and integer target, return two distinct 0-based indices i and j such that nums[i] + nums[j] == target in better than O(n^2) time.",
  },
  // Java Track
  {
    id: "java-peak-bs",
    track: "java",
    language: "java",
    label: "Find Peak Element",
    tag: "Java · Binary Search",
    statement:
      "In Java, given an int[] nums array where adjacent elements differ, find the index of any peak element strictly greater than its neighbors in O(log n) time.",
  },
  {
    id: "java-valid-brackets",
    track: "java",
    language: "java",
    label: "Valid Parentheses",
    tag: "Java · ArrayDeque Stack",
    statement:
      "In Java, given a String s containing only '(', ')', '{', '}', '[' and ']', determine whether every opening bracket is closed in the correct nested order.",
  },
  {
    id: "java-bfs-grid",
    track: "java",
    language: "java",
    label: "Shortest Grid Path",
    tag: "Java · BFS Queue",
    statement:
      "In Java, given an n x n binary matrix grid of 0s and 1s, find the shortest path length from top-left (0,0) to bottom-right (n-1,n-1) moving only through 0 cells, or return -1.",
  },
  // C / C++ Track
  {
    id: "cpp-bs-overflow",
    track: "cpp",
    language: "cpp",
    label: "Lower Bound Search",
    tag: "C / C++ · Binary Search",
    statement:
      "In C++, given a sorted vector<int> nums and an integer target, return the first index where target could be inserted in order (lower bound) in O(log n) time without integer overflow.",
  },
  {
    id: "cpp-two-pointers",
    track: "cpp",
    language: "cpp",
    label: "Container Most Water",
    tag: "C / C++ · Two Pointers",
    statement:
      "In C++, given vector<int> heights representing vertical lines, find two lines that together with the x-axis hold the maximum water in O(n) time and O(1) space.",
  },
  {
    id: "cpp-coin-dp",
    track: "cpp",
    language: "cpp",
    label: "Minimum Coin Change",
    tag: "C / C++ · Dynamic Programming",
    statement:
      "In C++, given vector<int> coins and an integer amount, find the minimum number of coins needed to make up amount, or return -1 if impossible.",
  },
  // General Algorithms & Logic Track
  {
    id: "dsa-stock",
    track: "dsa",
    language: "general",
    label: "Best Stock Profit",
    tag: "Greedy · Single Pass",
    statement:
      "Given an array prices where prices[i] is the stock price on day i, find the maximum profit from one buy followed by one later sell (or 0 if no profit is possible).",
  },
  {
    id: "dsa-intervals",
    track: "dsa",
    language: "general",
    label: "Merge Intervals",
    tag: "Sorting · Intervals",
    statement:
      "Given an array of intervals [start, end], merge all overlapping intervals and return an array of the non-overlapping intervals covering all input ranges.",
  },
  {
    id: "dsa-subsets",
    track: "dsa",
    language: "general",
    label: "Generate All Subsets",
    tag: "Backtracking",
    statement:
      "Given an integer array nums of unique elements, return all possible subsets (the power set) without duplicate subsets.",
  },
];

export const SAMPLE_PROBLEMS = PROBLEM_LIBRARY.slice(0, 5);
