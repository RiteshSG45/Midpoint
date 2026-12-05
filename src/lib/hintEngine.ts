import { card } from "./card";

export type LanguageId = "general" | "python" | "java" | "cpp" | "javascript";

export interface HintItem {
  level: 1 | 2 | 3;
  label: string;
  text: string;
}

export interface ProblemAnalysis {
  title: string;
  pattern: string;
  language: LanguageId;
  difficulty: "Foundational" | "Intermediate" | "Advanced";
  summary: string;
  constraints: string[];
  edgeCases: string[];
  languageTip: string;
  hints: HintItem[];
  guidingQuestions: string[];
}

export interface ProblemSignals {
  arrays: number[][];
  target: string | null;
  identifiers: string[];
  complexityTarget: string | null;
  inputShape: string;
  properties: string[];
  language: LanguageId;
}

interface PatternSpec {
  id: string;
  pattern: string;
  difficulty: "Foundational" | "Intermediate" | "Advanced";
  keywords: [RegExp, number][];
  build: (statement: string, s: ProblemSignals) => ProblemAnalysis;
}

export function detectLanguage(
  statement: string,
  hinted?: LanguageId,
): LanguageId {
  if (hinted && hinted !== "general") return hinted;
  if (/\b(?:python|bisect|dict|tuple|def\s+\w+|list\[)\b/i.test(statement))
    return "python";
  if (/\b(?:java|arraylist|hashmap|arraydeque|int\[\]|public\s+int)\b/i.test(statement))
    return "java";
  if (/\b(?:c\+\+|cpp|std::|vector<|unordered_map|size_t|nullptr|pointer\s*\*)\b/i.test(statement) || /\bin\s+c\b/i.test(statement))
    return "cpp";
  if (/\b(?:javascript|typescript|math\.floor)\b/i.test(statement))
    return "javascript";
  return "general";
}

function getLanguageTip(lang: LanguageId, pattern: string): string {
  switch (lang) {
    case "python":
      return /Binary Search/i.test(pattern)
        ? "Python tip: use integer floor division `//` (not `/`) when computing `mid`, and watch slice copies `nums[a:b]` which cost O(k) space."
        : "Python tip: prefer `dict`/`set` for O(1) lookups and `collections.deque` (O(1) `popleft`) instead of `list.pop(0)` (O(n)).";
    case "java":
      return /Binary Search/i.test(pattern)
        ? "Java tip: compute `low + (high - low) / 2` to avoid 32-bit `int` overflow, and use `.equals()` rather than `==` on boxed `Integer` or `String`."
        : "Java tip: prefer `ArrayDeque` over legacy `Stack`, and remember `arr.length` vs `str.length()` vs `list.size()`.";
    case "cpp":
      return /Binary Search/i.test(pattern)
        ? "C / C++ tip: use `low + (high - low) / 2` to avoid overflow, and beware `size_t` unsigned underflow if `mid == 0` and you compute `mid - 1`."
        : "C / C++ tip: pass containers like `const vector<int>&` by reference to avoid accidental O(n) copies, and guard against `nullptr` before dereferencing.";
    case "javascript":
      return /Binary Search/i.test(pattern)
        ? "JS tip: JavaScript numbers are floats — always wrap `(low + high) / 2` in `Math.floor(...)` (or `low + ((high - low) >> 1)`)."
        : "JS tip: use `Map` / `Set` instead of plain objects when keys can be numbers or arbitrary strings.";
    default:
      return "Language tip: check integer division (floor vs float), 0-based bounds, and empty-input guards in your chosen language.";
  }
}

export function extractProblemSignals(
  statement: string,
  preferredLanguage?: LanguageId,
): ProblemSignals {
  const arrays: number[][] = [];
  const arrayMatches = statement.match(/\[(?:\s*-?\d+(?:\s*,\s*-?\d+)*\s*)\]/g) ?? [];
  for (const raw of arrayMatches.slice(0, 2)) {
    const nums = raw
      .slice(1, -1)
      .split(",")
      .map((n) => Number(n.trim()))
      .filter((n) => !Number.isNaN(n));
    if (nums.length >= 2) arrays.push(nums);
  }

  const targetMatch =
    statement.match(/target(?:\s+(?:value|integer|element|is|=|:))?\s+(-?\d+)/i) ??
    statement.match(/find(?:\s+the\s+index\s+of)?\s+(-?\d+)\b/i);
  const target = targetMatch ? targetMatch[1] : null;

  const idCandidates = [
    "nums",
    "arr",
    "array",
    "target",
    "prices",
    "matrix",
    "grid",
    "head",
    "root",
    "intervals",
    "edges",
    "coins",
    "words",
    "s",
    "t",
    "k",
  ];
  const identifiers = idCandidates.filter((id) =>
    new RegExp(`\\b${id}\\b`).test(statement),
  );

  const compMatch = statement.match(/O\([^)]+\)/i);
  const complexityTarget = compMatch ? compMatch[0] : null;

  let inputShape = "input";
  if (/\b(?:matrix|grid|2d)\b/i.test(statement)) inputShape = "2D grid / matrix";
  else if (/\b(?:tree|bst|root|binary tree)\b/i.test(statement))
    inputShape = "tree";
  else if (/\b(?:linked list|listnode|head)\b/i.test(statement))
    inputShape = "linked list";
  else if (/\b(?:graph|edges|vertices|nodes|island)\b/i.test(statement))
    inputShape = "graph";
  else if (/\b(?:intervals?|ranges?)\b/i.test(statement))
    inputShape = "intervals";
  else if (/\b(?:string|substring|palindrome|parenthes|bracket|char)/i.test(statement))
    inputShape = "string";
  else if (/\b(?:array|nums|arr|list|elements|integers|prices)\b/i.test(statement) || arrays.length > 0)
    inputShape = "array";

  const propMap: [RegExp, string][] = [
    [/\bsorted|ascending|descending|non-decreasing\b/i, "sorted order"],
    [/\bdistinct|unique\b/i, "distinct elements"],
    [/\bcontiguous|subarray|substring\b/i, "contiguous slice"],
    [/\bsubsequence\b/i, "subsequence"],
    [/\bin-?place\b/i, "in-place update"],
    [/\b0-?indexed|zero-?based\b/i, "0-based indexing"],
    [/\bduplicates?|repeating\b/i, "possible duplicates"],
    [/\brotated\b/i, "rotated order"],
  ];
  const properties = propMap
    .filter(([re]) => re.test(statement))
    .map(([, label]) => label);

  const language = detectLanguage(statement, preferredLanguage);

  return {
    arrays,
    target,
    identifiers,
    complexityTarget,
    inputShape,
    properties,
    language,
  };
}

function inferTitle(statement: string, fallbackTitle: string): string {
  const cleaned = statement.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 54 && !/[.;]/.test(cleaned)) return cleaned;
  if (/\btwo\s+sum\b/i.test(cleaned) || /nums\[i\]\s*\+\s*nums\[j\]/i.test(cleaned))
    return "Two Sum Pair Lookup";
  if (/\b31\b/.test(cleaned) && /\bsorted\b/i.test(cleaned))
    return "Search Sorted Array for 31";
  if (/\blongest\b.*\bsubstring\b.*\brepeat/i.test(cleaned))
    return "Longest Unique Substring";
  if (/\bbracket|parenthes/i.test(cleaned)) return "Valid Nested Brackets";
  if (/\bstock|profit|prices\b/i.test(cleaned)) return "Maximum Single-Trade Profit";
  if (/\bmerge\b.*\bintervals?\b/i.test(cleaned)) return "Merge Overlapping Intervals";
  if (/\bcycle\b.*\blinked list\b/i.test(cleaned)) return "Detect Linked List Cycle";
  if (/\bpalindrome\b/i.test(cleaned)) return "Palindrome Verification";
  if (/\bcoin\b.*\bchange\b/i.test(cleaned)) return "Minimum Coin Change";
  if (/\bclimb\b.*\bstairs\b/i.test(cleaned)) return "Climbing Stairs Ways";
  return fallbackTitle;
}

const PATTERNS: PatternSpec[] = [
  {
    id: "binary-search",
    pattern: "Binary Search",
    difficulty: "Foundational",
    keywords: [
      [/\bbinary search\b/i, 6],
      [/\bsorted\b/i, 4],
      [/O\(\s*log\s*n\s*\)/i, 6],
      [/\bmidpoint|mid\b/i, 4],
      [/\brotated\b/i, 4],
      [/\blower bound|upper bound|peak|first.*occurrence|last.*occurrence\b/i, 5],
      [/\bsearch\b/i, 2],
      [/\breturn -1\b/i, 2],
    ],
    build: (statement, s) => {
      const sampleArr = s.arrays[0];
      const lenNote = sampleArr ? ` (length ${sampleArr.length})` : "";
      const targetNote = s.target ? ` target ${s.target}` : " the target";
      const arrRef = s.identifiers.includes("arr")
        ? "arr"
        : s.identifiers.includes("nums")
          ? "nums"
          : "the array";
      const firstMid = sampleArr
        ? ` For indices 0..${sampleArr.length - 1}, start by inspecting index ${Math.floor((sampleArr.length - 1) / 2)}.`
        : "";

      return {
        title: inferTitle(statement, "Binary Search on Sorted Space"),
        pattern: "Binary Search",
        language: s.language,
        difficulty: "Foundational",
        summary: `Locate${targetNote} inside ${arrRef}${lenNote} by repeatedly halving the active search interval.`,
        constraints: [
          "Search range relies on sorted / monotonic ordering",
          s.complexityTarget
            ? `Target complexity: ${s.complexityTarget}`
            : "Aim for O(log n) time and O(1) iterative space",
          s.properties.includes("0-based indexing")
            ? "Use 0-based indices (0 to n - 1)"
            : "Keep boundary indices consistent (0 to length - 1)",
        ],
        edgeCases: [
          "Empty input or single-element range (low === high)",
          `Target${s.target ? ` (${s.target})` : ""} sits at index 0, the last index, or is absent (-1)`,
          "Updating bounds with mid + 1 / mid - 1 instead of mid to avoid infinite loops",
        ],
        languageTip: getLanguageTip(s.language, "Binary Search"),
        hints: [
          {
            level: 1,
            label: "Intuition & Halving",
            text: `Because ${arrRef} is ordered, checking a single element tells you which entire half cannot hold${targetNote}. Which index sits right in the middle of [low, high]?${firstMid}`,
          },
          {
            level: 2,
            label: "Boundary Updates",
            text: `Compare ${arrRef}[mid] with${targetNote}: if ${arrRef}[mid] is too small, everything at or left of mid is eliminated — shift low past mid. If it is too large, shift high just before mid.`,
          },
          {
            level: 3,
            label: "Loop Condition & Termination",
            text: "Keep looping while low <= high so even a 1-element interval (low === high) gets checked. When low crosses past high, the target is guaranteed absent.",
          },
        ],
        guidingQuestions: [
          "What are the exact initial values of low and high?",
          "Why does setting low = mid instead of low = mid + 1 risk an infinite loop?",
          "How many elements are discarded after the very first comparison?",
        ],
      };
    },
  },
  {
    id: "two-sum-hash",
    pattern: "Hash Map Lookup",
    difficulty: "Foundational",
    keywords: [
      [/\btwo\s+sum\b/i, 7],
      [/nums\[i\]\s*\+\s*nums\[j\]/i, 7],
      [/\badd up to\b|\bsum to target\b|\bpair.*sum\b/i, 5],
      [/\bcomplement\b/i, 5],
      [/\bfrequency|count occurrences|anagram|duplicate\b/i, 4],
      [/\bbetter than O\(n\^?2\)\b/i, 4],
      [/\bdistinct indices\b/i, 3],
    ],
    build: (statement, s) => {
      const varName = s.identifiers.includes("nums") ? "nums" : "the array";
      const targetRef = s.target ?? "target";
      return {
        title: inferTitle(statement, "Constant-Time Complement Lookup"),
        pattern: "Hash Map Lookup",
        language: s.language,
        difficulty: "Foundational",
        summary: `Eliminate the nested O(n^2) scan by remembering values seen so far in ${varName} while scanning once.`,
        constraints: [
          "Avoid O(n^2) nested loops over all pairs",
          "Indices i and j must be distinct (cannot reuse the same element twice)",
          "Preserve original indices when returning positions",
        ],
        edgeCases: [
          `Duplicate values that sum to ${targetRef} (e.g., [3, 3] for target 6)`,
          "Negative numbers or zero inside the array",
          "No valid pair exists in input",
        ],
        languageTip: getLanguageTip(s.language, "Hash Map Lookup"),
        hints: [
          {
            level: 1,
            label: "Reframe the Pair",
            text: `When standing at ${varName}[i], you do not need to search for every possible partner — there is only ONE exact number that pairs with it to make ${targetRef}. What is that partner value?`,
          },
          {
            level: 2,
            label: "O(1) Memory Lookup",
            text: "As you scan left to right, store each visited number and its index in a Hash Map (object/Map) so checking whether its needed partner appeared earlier takes O(1) time.",
          },
          {
            level: 3,
            label: "Order of Check vs Insert",
            text: "Check whether the complement is already in your map BEFORE storing the current element. That guarantees an element never pairs with its own index.",
          },
        ],
        guidingQuestions: [
          "Given current value x and target, what exact key should you look up?",
          "Why does checking the map before inserting handle duplicates like [3, 3] cleanly?",
          "What is the resulting time and extra space complexity?",
        ],
      };
    },
  },
  {
    id: "sliding-window",
    pattern: "Sliding Window",
    difficulty: "Intermediate",
    keywords: [
      [/\bsliding window\b/i, 7],
      [/\bcontiguous\b/i, 4],
      [/\bsubstring\b/i, 4],
      [/\bsubarray\b/i, 4],
      [/\bwithout repeating\b|\bno duplicate characters\b/i, 6],
      [/\bat most k\b|\bexact(?:ly)? k\b/i, 4],
      [/\blongest\b|\bshortest\b/i, 2],
    ],
    build: (statement, s) => {
      const targetVar = s.identifiers.includes("s") ? "s" : "the input";
      return {
        title: inferTitle(statement, "Sliding Window Range Optimization"),
        pattern: "Sliding Window",
        language: s.language,
        difficulty: "Intermediate",
        summary: `Maintain a dynamic contiguous window [left..right] over ${targetVar} instead of re-scanning every starting position.`,
        constraints: [
          "Slice must remain contiguous (no skipping characters/elements)",
          "Each pointer (left and right) should only move forward for O(n) total work",
          "Track window validity with a Set, frequency Map, or running sum",
        ],
        edgeCases: [
          "Empty string / empty array (answer is 0)",
          "All elements identical (window shrinks back to size 1)",
          "Entire input satisfies the condition (answer equals length)",
        ],
        languageTip: getLanguageTip(s.language, "Sliding Window"),
        hints: [
          {
            level: 1,
            label: "Avoid Restarting at Every Index",
            text: `If [left..right - 1] is already valid, ask yourself: when extending right adds a violation, do you really need to reset back to left + 1 and re-check everything?`,
          },
          {
            level: 2,
            label: "Expand & Shrink Invariant",
            text: "Expand right one step at a time. Whenever the window breaks the rule (like a duplicate character or sum exceeding the limit), advance left until the window is valid again.",
          },
          {
            level: 3,
            label: "Monotonic Left Pointer",
            text: "If jumping left directly using a last-seen index map, take Math.max(left, lastSeen + 1) so left never moves backward to stale characters outside the active window.",
          },
        ],
        guidingQuestions: [
          "What state do you need inside the window to test validity in O(1) time?",
          "When is the best moment to update your best answer — before or after shrinking?",
          "Why is the total number of pointer moves at most 2n?",
        ],
      };
    },
  },
  {
    id: "stack-matching",
    pattern: "Stack (LIFO Matching)",
    difficulty: "Foundational",
    keywords: [
      [/\bparenthes(?:is|es)|brackets?|braces?\b/i, 7],
      [/\bopening\b.*\bclosing\b|\bnested order\b/i, 6],
      [/\bstack\b/i, 5],
      [/\bnext greater|histogram|daily temperatures|rpn|postfix\b/i, 6],
      [/\bvalid\b/i, 2],
    ],
    build: (statement, s) => ({
      title: inferTitle(statement, "LIFO Stack Structure"),
      pattern: "Stack (LIFO Matching)",
      language: s.language,
      difficulty: "Foundational",
      summary:
        "Track the most recent unresolved element or opening symbol so it can be matched or resolved in Last-In, First-Out order.",
      constraints: [
        "Most recently opened / pending item must be closed or resolved first",
        "Single left-to-right pass achieves O(n) time and O(n) worst-case space",
      ],
      edgeCases: [
        "Empty string (trivially valid) or odd length (cannot all pair up)",
        "Closing symbol encountered when the stack is already empty",
        "Leftover unmatched items remaining on the stack at the end",
      ],
      languageTip: getLanguageTip(s.language, "Stack"),
      hints: [
        {
          level: 1,
          label: "Why Counters Alone Fail",
          text: "Counting '(' vs ')' works for one symbol type, but fails for '([)]'. Notice which symbol must be closed next whenever you see a closing bracket.",
        },
        {
          level: 2,
          label: "LIFO Memory",
          text: "Store unresolved opening symbols in a Stack. Each opening symbol goes on top; each closing symbol must match and pop the exact item currently on top.",
        },
        {
          level: 3,
          label: "Empty Stack & Leftover Checks",
          text: "Guard against popping from an empty stack mid-scan (immediate invalid), and check after the loop finishes that no unclosed symbols remain.",
        },
      ],
      guidingQuestions: [
        "What does an empty stack at the end of the string prove?",
        "What should happen immediately if a closing bracket sees an empty stack?",
        "How can a small lookup map simplify matching each closer to its opener?",
      ],
    }),
  },
  {
    id: "two-pointers",
    pattern: "Two Pointers",
    difficulty: "Intermediate",
    keywords: [
      [/\btwo pointers?\b/i, 7],
      [/\bpalindrome\b/i, 6],
      [/\bcontainer with most water|3sum|three sum|triplet\b/i, 6],
      [/\bmove zeroes|remove duplicates|in-?place\b/i, 4],
      [/\bsorted\b/i, 2],
    ],
    build: (statement, s) => ({
      title: inferTitle(statement, "Converging / Fast-Slow Pointers"),
      pattern: "Two Pointers",
      language: s.language,
      difficulty: "Intermediate",
      summary:
        "Coordinate two indices (opposite ends or slow/fast) to eliminate nested loops in O(n) or O(n log n) time and O(1) extra space.",
      constraints: [
        "Maintain O(1) auxiliary space by moving indices rather than allocating copies",
        "Define a clear rule for which pointer advances each step",
      ],
      edgeCases: [
        "0 or 1 element input",
        "Duplicate elements when skipping repeated pairs/triplets",
        "Pointer crossing condition (left < right vs left <= right)",
      ],
      languageTip: getLanguageTip(s.language, "Two Pointers"),
      hints: [
        {
          level: 1,
          label: "Spot the Monotonic Decision",
          text: "When one pointer sits at the start and one at the end, look at the current metric (sum, area, or character match). Which pointer MUST move if you want to improve or fix it?",
        },
        {
          level: 2,
          label: "One Step Per Iteration",
          text: "Each step should permanently rule out at least one boundary index so total pointer steps stay linear across the scan.",
        },
        {
          level: 3,
          label: "Termination & Duplicates",
          text: "Stop once pointers meet or cross (left >= right for distinct pairs), and if duplicates are forbidden in output, skip identical adjacent values after recording a match.",
        },
      ],
      guidingQuestions: [
        "Should your pointers start at opposite ends or both at index 0 (slow/fast)?",
        "When the pointers move, why are you guaranteed never to skip a valid answer?",
      ],
    }),
  },
  {
    id: "greedy-single-pass",
    pattern: "Single-Pass State / Greedy",
    difficulty: "Foundational",
    keywords: [
      [/\bstock|profit|buy.*sell|prices\b/i, 7],
      [/\bintervals?|meeting rooms|non-overlapping|merge intervals\b/i, 6],
      [/\bjump game|greedy|maximum subarray|kadane\b/i, 6],
    ],
    build: (statement, s) => ({
      title: inferTitle(statement, "Optimal Running State"),
      pattern: "Single-Pass State / Greedy",
      language: s.language,
      difficulty: "Foundational",
      summary:
        "Track only the minimal summary of past elements needed to make the best local choice at the current step.",
      constraints: [
        "Future decisions cannot retroactively change earlier timestamps/order",
        "Target O(n) single pass (or O(n log n) if sorting intervals first)",
      ],
      edgeCases: [
        "Single item or empty input",
        "Strictly decreasing / unfavorable values (ensure default floor like 0)",
        "Touching boundary intervals (e.g. [1, 4] and [4, 5])",
      ],
      languageTip: getLanguageTip(s.language, "Greedy"),
      hints: [
        {
          level: 1,
          label: "What Do You Actually Need From the Past?",
          text: "If you commit to an action at index i, you do not need to re-scan indices 0..i-1. What single running best value summarizes everything before i?",
        },
        {
          level: 2,
          label: "Update Order",
          text: "At each step, test whether extending/pairing with your running state beats your best answer so far, then update the running state itself (or sort first if order isn't fixed).",
        },
        {
          level: 3,
          label: "Zero / Negative Floor",
          text: "Verify what should be returned when no favorable choice exists (for example, 0 profit if prices only fall, or merging touching endpoints when start <= prevEnd).",
        },
      ],
      guidingQuestions: [
        "What single variable captures all necessary history up to index i?",
        "Does sorting the input first unlock a simple greedy invariant?",
      ],
    }),
  },
  {
    id: "dynamic-programming",
    pattern: "Dynamic Programming",
    difficulty: "Intermediate",
    keywords: [
      [/\bdynamic programming|dp\b/i, 7],
      [/\bnumber of ways|how many ways|count ways\b/i, 6],
      [/\bcoin\s*change|coins?\b.*\bamount\b|\bminimum number of\b/i, 6],
      [/\bknapsack|climb.*stairs|house robber|edit distance\b/i, 7],
      [/\blongest increasing|longest common subsequence\b/i, 6],
      [/\bminimum cost|maximum sum\b/i, 3],
    ],
    build: (statement, s) => ({
      title: inferTitle(statement, "Overlapping Subproblem State"),
      pattern: "Dynamic Programming",
      language: s.language,
      difficulty: "Intermediate",
      summary:
        "Break the problem into smaller subproblems whose answers can be cached and combined via a recurrence relation.",
      constraints: [
        "Identify the minimal state parameters needed to describe a subproblem uniquely",
        "Specify explicit base cases before computing transitions",
      ],
      edgeCases: [
        "Zero-size or target = 0 base case",
        "Impossible states (sentinel like Infinity or -1)",
        "Iteration direction (forward vs backward in 1D space-optimized DP)",
      ],
      languageTip: getLanguageTip(s.language, "Dynamic Programming"),
      hints: [
        {
          level: 1,
          label: "Define the Subproblem in English",
          text: "Write down what dp[i] (or dp[i][j]) means in plain words — for example, the best answer using only the first i items or reaching state i.",
        },
        {
          level: 2,
          label: "Find the Last Decision",
          text: "Ask: what was the very last step taken to arrive at state i? Express dp[i] solely in terms of smaller, already-solved states.",
        },
        {
          level: 3,
          label: "Base Cases & Impossible States",
          text: "Check your smallest inputs (0 or 1) and initialize unreachable states cleanly so invalid transitions never pollute min/max or sum counts.",
        },
      ],
      guidingQuestions: [
        "What exact choices can transition into state i?",
        "What are the base values at index 0 (or empty prefix)?",
        "Can you compress a 2D table down to 1D if each row only reads the previous row?",
      ],
    }),
  },
  {
    id: "bfs-dfs-graph",
    pattern: "Graph / Tree Traversal (BFS / DFS)",
    difficulty: "Intermediate",
    keywords: [
      [/\bshortest path|minimum steps|nearest|level order|rotting\b/i, 6],
      [/\bbreadth[- ]first|depth[- ]first|bfs|dfs|topological\b/i, 7],
      [/\bislands?|connected components?|grid|matrix|tree|bst|root|graph|edges\b/i, 4],
      [/\bsubsets?|permutations?|combinations?|backtrack\b/i, 6],
    ],
    build: (statement, s) => {
      const isShortest = /\bshortest|minimum steps|level|nearest|bfs\b/i.test(statement);
      const isBacktrack = /\bsubsets?|permutations?|combinations?|backtrack\b/i.test(statement);
      const label = isBacktrack
        ? "Backtracking (Choose / Explore / Unchoose)"
        : isShortest
          ? "Breadth-First Search (Queue)"
          : "Depth-First / Tree Traversal";
      return {
        title: inferTitle(statement, label),
        pattern: label,
        language: s.language,
        difficulty: "Intermediate",
        summary: isBacktrack
          ? "Explore decision branches recursively, recording valid states and undoing each choice before trying the next."
          : isShortest
            ? "Expand states layer by layer with a FIFO queue so the first time you reach the goal guarantees minimum steps."
            : "Traverse connected nodes or tree branches recursively while guarding against revisiting states.",
        constraints: [
          isShortest
            ? "Use a Queue for unweighted shortest distance"
            : "Track visited nodes/cells so cycles never loop forever",
          "Stay within grid/tree bounds before reading neighbors",
        ],
        edgeCases: [
          "Empty graph/tree (root === null or empty grid)",
          "Disconnected components or unreachable targets",
          "Mutating/marking visited before pushing to queue to prevent duplicate visits",
        ],
        languageTip: getLanguageTip(s.language, label),
        hints: [
          {
            level: 1,
            label: "Model States & Transitions",
            text: isBacktrack
              ? "Draw the decision tree for a tiny example of size 2 or 3. At each level, what choices are available from the current state?"
              : "Identify what a single 'node' (or grid cell) represents and list the valid neighbor transitions from it.",
          },
          {
            level: 2,
            label: isShortest ? "Layer-by-Layer Queue" : "Visited Guard & Base Case",
            text: isShortest
              ? "Seed a Queue with the starting state(s) at distance 0. Process one layer at a time (or store distance alongside the state) and mark visited immediately on enqueue."
              : "Write the base case first (out-of-bounds, null node, or already visited), then recurse on neighbors and combine their results.",
          },
          {
            level: 3,
            label: "Clean State & Boundaries",
            text: isBacktrack
              ? "Copy your current path when saving a completed answer (so later pops don't mutate it), and undo the last choice right after the recursive call returns."
              : "Double-check boundary checks (row/col in [0..rows-1, 0..cols-1]) and what value to return if the target is unreachable.",
          },
        ],
        guidingQuestions: [
          "What defines a node/state and what are its valid neighbors?",
          "When should you mark a state as visited to avoid duplicate work?",
        ],
      };
    },
  },
];

function buildGeneralAnalysis(statement: string, s: ProblemSignals): ProblemAnalysis {
  const idNote = s.identifiers.length
    ? ` using ${s.identifiers.slice(0, 3).join(", ")}`
    : "";
  const propNote = s.properties.length
    ? s.properties.join(", ")
    : "input invariants";
  return {
    title: inferTitle(statement, "Custom Problem Analysis"),
    pattern: "Algorithmic Decomposition",
    language: s.language,
    difficulty: "Intermediate",
    summary: `Decompose this ${s.inputShape} problem${idNote} by starting from a brute-force invariant and removing redundant work.`,
    constraints: [
      `Input shape: ${s.inputShape}${s.properties.length ? ` (${propNote})` : ""}`,
      s.complexityTarget
        ? `Target complexity: ${s.complexityTarget}`
        : "Identify whether O(n log n) or O(n) beats brute force",
    ],
    edgeCases: [
      `Minimal or empty ${s.inputShape}`,
      "All identical elements, negative values, or boundary values",
      "No valid answer / absent target handling",
    ],
    languageTip: getLanguageTip(s.language, "General"),
    hints: [
      {
        level: 1,
        label: "Trace a Tiny Example First",
        text: `Ignore code for 30 seconds and solve a tiny 3-to-4 element ${s.inputShape} example by hand. Notice what information you repeatedly look up.`,
      },
      {
        level: 2,
        label: "Eliminate Repeated Work",
        text: `Ask what brute force checks over and over. Can ${s.properties.includes("sorted order") ? "binary search or two pointers" : "a Hash Map, Stack, Sliding Window, or running state"} cache or skip that work in one pass?`,
      },
      {
        level: 3,
        label: "Check Boundaries Before Coding",
        text: "Before finalizing, verify your loop termination condition, empty/1-element base cases, and exact return type (index vs value vs boolean).",
      },
    ],
    guidingQuestions: [
      "What does the naive brute-force approach do, and what is its bottleneck?",
      "What single invariant stays true after every step of your algorithm?",
      "What happens on an empty or 1-element input?",
    ],
  };
}

export function analyzeProblemStatement(
  statement: string,
  preferredLanguage?: LanguageId,
): ProblemAnalysis {
  const trimmed = statement.trim();
  const signals = extractProblemSignals(trimmed, preferredLanguage);

  let best: PatternSpec | null = null;
  let bestScore = 0;

  for (const spec of PATTERNS) {
    let score = 0;
    for (const [re, weight] of spec.keywords) {
      if (re.test(trimmed)) score += weight;
    }
    if (score > bestScore) {
      bestScore = score;
      best = spec;
    }
  }

  if (best && bestScore >= 4) {
    return best.build(trimmed, signals);
  }
  return buildGeneralAnalysis(trimmed, signals);
}

export type HintDepth = "nudge" | "focused" | "guided";
export type HintRequestKind =
  | "chat"
  | "hint"
  | "check"
  | "complexity"
  | "dry-run"
  | "tests";

export interface HintCoachInput {
  message: string;
  chatMode: "guide" | "check";
  requestKind: HintRequestKind;
  hintDepth?: HintDepth;
  problemStatement?: string;
  language?: LanguageId;
  analysis?: ProblemAnalysis | null;
  hintsUnlocked?: number;
  history?: { role: "user" | "assistant"; text: string }[];
  workspace?: {
    attempt?: string;
    pointers?: { Low: number | null; Mid: number | null; High: number | null };
    notebook?: { rows: string[][]; index: string; count: string };
    codeLabSource?: string;
  };
}

function inspectAttempt(
  attempt: string,
  statement: string,
  analysis: ProblemAnalysis | null,
  pointers?: { Low: number | null; Mid: number | null; High: number | null },
): string[] {
  const findings: string[] = [];
  const combined = `${attempt}\n${statement}`;

  // 1. Check live Binary Search RangeSketch pointers if any are placed
  if (
    pointers &&
    (pointers.Low !== null || pointers.Mid !== null || pointers.High !== null)
  ) {
    const { Low, Mid, High } = pointers;
    if (Low !== null && High !== null && Low > High) {
      findings.push(
        `- **Pointer order**: Your \`Low\` (${Low}) is currently greater than \`High\` (${High}). When \`low > high\`, the search window is empty and the loop should terminate.`,
      );
    } else if (Low !== null && High !== null && Mid !== null) {
      const expectedMid = Math.floor((Low + High) / 2);
      if (Mid !== expectedMid) {
        findings.push(
          `- **Midpoint check**: With \`Low = ${Low}\` and \`High = ${High}\`, check \`Math.floor((${Low} + ${High}) / 2)\` — your \`Mid\` (${Mid}) isn't the midpoint of that range.`,
        );
      } else {
        const val = card.array[Mid];
        findings.push(
          `- **Pointer check**: \`Low = ${Low}\`, \`High = ${High}\`, \`Mid = ${Mid}\` (value \`${val}\`) is the exact midpoint! Compare \`${val}\` with target \`${card.target}\` to decide which half can be discarded.`,
        );
      }
    } else {
      findings.push(
        `- **Partial sketch**: You have placed ${Low !== null ? `Low=${Low}` : ""}${Mid !== null ? ` Mid=${Mid}` : ""}${High !== null ? ` High=${High}` : ""}. Place all three pointers on the array so we can verify the whole step.`,
      );
    }
  }

  const trimmed = attempt.trim();
  if (!trimmed) return findings;

  // 2. Inspect code/pseudocode heuristics
  const hasNestedLoops =
    /(?:for|while)\s*\([^)]*\)[\s\S]{0,220}?(?:for|while)\s*\(/.test(trimmed);
  if (
    hasNestedLoops &&
    analysis &&
    /Hash Map|Binary Search|Sliding Window|Two Pointers|Single-Pass/i.test(
      analysis.pattern,
    )
  ) {
    findings.push(
      `- **Complexity bottleneck**: Your draft uses nested loops (\`O(n²)\`). Hint: try replacing the inner scan with **${analysis.pattern}** to bring this down.`,
    );
  }

  if (/\(\s*low\s*\+\s*high\s*\)\s*\/\s*2/i.test(trimmed)) {
    if (analysis?.language === "python" && !/\/\//.test(trimmed)) {
      findings.push(
        `- **Python floor division**: In Python, \`/\` returns a float (\`4.0\`). Use \`//\` (\`(low + high) // 2\`) for integer indices.`,
      );
    } else if (analysis?.language === "java" || analysis?.language === "cpp") {
      findings.push(
        `- **Overflow-safe midpoint**: In ${analysis.language === "java" ? "Java" : "C / C++"}, \`(low + high) / 2\` can overflow 32-bit \`int\` for huge arrays. Prefer \`low + (high - low) / 2\`.`,
      );
    } else if (!/floor|>>|Math\.trunc|\/\//i.test(trimmed)) {
      findings.push(
        `- **Integer midpoint**: In JavaScript, \`(low + high) / 2\` can produce a \`.5\` decimal (like \`6.5\`). Remember to take the floor (\`Math.floor(...)\`).`,
      );
    }
  }

  if (/\bsize_t\b/.test(trimmed) && /\bmid\s*-\s*1\b/.test(trimmed)) {
    findings.push(
      `- **Unsigned underflow risk**: With \`size_t\`, computing \`high = mid - 1\` when \`mid == 0\` wraps around to \`SIZE_MAX\`! Use signed \`int\` / \`long\` or guard \`mid == 0\`.`,
    );
  }

  if (/\.pop\(\s*0\s*\)/.test(trimmed)) {
    findings.push(
      `- **Queue performance**: \`list.pop(0)\` in Python shifts all elements in \`O(n)\` time. Use \`collections.deque.popleft()\` for \`O(1)\` queue pops.`,
    );
  }

  if (/\bwhile\s*\(\s*low\s*<\s*high\s*\)/i.test(trimmed) && /\blow\s*=\s*mid\s*\+\s*1/.test(trimmed) && /\bhigh\s*=\s*mid\s*-\s*1/.test(trimmed)) {
    findings.push(
      `- **Loop boundary**: With \`low = mid + 1\` and \`high = mid - 1\`, using \`while (low < high)\` skips checking the case where \`low === high\`. Check what happens on a 1-element range!`,
    );
  }

  if (/\b(low|left)\s*=\s*mid\b(?!\s*[+-])/.test(trimmed) && /\bwhile\s*\(\s*(?:low|left)\s*<=\s*(?:high|right)\s*\)/.test(trimmed)) {
    findings.push(
      `- **Infinite loop trap**: Assigning \`low = mid\` inside \`low <= high\` never shrinks a 1-element (or 2-element) range. Advance past \`mid\` once \`arr[mid]\` has already been checked.`,
    );
  }

  if (/\bpop\s*\(\s*\)/.test(trimmed) && !/length|empty|isEmpty/i.test(trimmed) && /stack/i.test(combined)) {
    findings.push(
      `- **Empty stack guard**: Before calling \`pop()\`, check what happens if a closing symbol arrives when your stack is already empty.`,
    );
  }

  if (/map|set|has\(|get\(/i.test(trimmed) && /two sum|complement|target\s*-/i.test(combined)) {
    findings.push(
      `- **Map order check**: Good direction using a Map/Set! Double-check whether you test for \`target - current\` *before* inserting the current index so an element can't pair with itself.`,
    );
  }

  if (!/\breturn\b/i.test(trimmed) && /(?:function|const|let|def)\b/.test(trimmed)) {
    findings.push(
      `- **Missing return**: Make sure your function explicitly returns the final result (including the fallback return like \`-1\` or \`0\` when no match is found).`,
    );
  }

  if (!findings.length) {
    findings.push(
      `- **Draft review**: Your current notes look thoughtful! To push forward, trace your logic step-by-step on a tiny 3-element input and an empty/1-element edge case.`,
    );
  }

  return findings;
}

export function generateHintReply(req: HintCoachInput): string {
  const msg = req.message.trim();
  const statement = req.problemStatement?.trim() || "";
  const analysis =
    req.analysis ??
    (statement.length >= 10
      ? analyzeProblemStatement(statement, req.language)
      : null);
  const hintsUsed = req.hintsUnlocked ?? 0;

  // 1. Refuse spoiler / full-code requests firmly and redirect to hints
  const wantsFullSpoiler =
    /\b(?:full|complete|entire|exact|final)\s+(?:solution|code|answer|implementation)\b|\bjust\s+(?:write|give|show)\b.{0,24}\b(?:code|solution|answer)\b|\bsolve\s+(?:it\s+)?for\s+me\b/i.test(
      msg,
    );

  if (wantsFullSpoiler) {
    const nextIdx = Math.min(2, hintsUsed);
    const hint = analysis?.hints[nextIdx];
    const q = analysis?.guidingQuestions[0];
    return [
      `I don’t give full solutions or copy-paste code — **Midpoint AI** is built specifically to guide you with hints so you solve it yourself.`,
      hint
        ? `### ${hint.label} (Hint 0${hint.level})\n${hint.text}`
        : `### Next Hint\nStart by writing down the brute-force approach on a 3-element example, then spot what work is repeated.`,
      q ? `**Try answering this first:** ${q}` : `Share your initial idea or draft on the left and I'll check it step by step!`,
    ].join("\n\n");
  }

  // 2. Check attempt / workspace / code
  const attemptSource = [
    req.workspace?.attempt ?? "",
    req.workspace?.codeLabSource ?? "",
    /```|`[^`]+`|\bfor\s*\(|\bwhile\s*\(|\bif\s*\(|\bmy (?:attempt|approach|code|pointers|draft)\b/i.test(msg)
      ? msg
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const asksForCheck =
    req.chatMode === "check" ||
    req.requestKind === "check" ||
    /\b(?:check|review|debug|fix|wrong|correct|track|my pointers|my attempt|my approach|my code|my draft)\b/i.test(
      msg,
    );

  if (asksForCheck) {
    const findings = inspectAttempt(
      attemptSource,
      statement,
      analysis,
      req.workspace?.pointers,
    );
    if (!attemptSource.trim() && findings.length === 0) {
      return [
        `Paste your idea, dry run, or partial code into **Your Attempt / Scratchpad** (or right here in chat) and I’ll inspect it for logic gaps without giving away the answer.`,
        analysis
          ? `To get started on **${analysis.title}**, try answering: *${analysis.guidingQuestions[0]}*`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    return [
      `### Attempt Feedback (Hints Only)`,
      findings.join("\n"),
      analysis
        ? `**Next check:** ${analysis.guidingQuestions[Math.min(analysis.guidingQuestions.length - 1, hintsUsed)]}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // 3. Adversarial test-case generator request
  if (
    req.requestKind === "tests" ||
    /\b(?:adversarial\s*tests?|test\s*cases?|sample\s*inputs?|break\s+my\s+code)\b/i.test(
      msg,
    )
  ) {
    if (!analysis) {
      return `Paste your **Problem Statement** on the left first so I can suggest tricky boundary and adversarial test cases tailored to it.`;
    }
    return [
      `### Adversarial Test Cases · ${analysis.title}`,
      analysis.edgeCases.map((e, i) => `- **Case ${i + 1}:** ${e}`).join("\n"),
      `- **Trace Check:** Verify return type and index bounds on length \`0\` and length \`1\` inputs before coding.`,
      `**Challenge:** Which of these cases would break a naive single-loop assumption?`,
    ].join("\n\n");
  }

  // 4. Dry-run trace walkthrough request
  if (
    req.requestKind === "dry-run" ||
    /\b(?:dry\s*run|walkthrough|step\s*by\s*step|trace\s+example|manual\s*trace)\b/i.test(
      msg,
    )
  ) {
    if (!analysis) {
      return `Share a **Problem Statement** on the left and I’ll walk you through a small manual dry run without giving away the implementation.`;
    }
    return [
      `### Mini Dry-Run · ${analysis.pattern}`,
      `- **Step 1:** Pick the smallest non-trivial input (3–4 items) that exercises the core rule of **${analysis.title}**.`,
      `- **Step 2:** Track your state variables on paper after each element before updating your answer: *${analysis.hints[0].text}*`,
      `**Your move:** What values do your state variables hold right after step 2?`,
    ].join("\n\n");
  }

  // 5. Edge cases / boundary questions
  if (/\b(?:edge\s*cases?|corner\s*cases?|empty|duplicates?|negative|overflow|bound(?:ary|aries|s)?|fail)\b/i.test(msg)) {
    if (!analysis) {
      return `Paste a **Problem Statement** on the left and click **Analyze with Gemini Hints ✦** — I’ll extract the exact edge cases and boundary traps for your problem.`;
    }
    return [
      `### Key Edge Cases for ${analysis.title}`,
      analysis.edgeCases.map((e) => `- ${e}`).join("\n"),
      `**Hint:** Test your logic mentally on the smallest valid input first, then on an input where no match exists.`,
    ].join("\n\n");
  }

  // 6. Complexity / optimization questions
  if (
    req.requestKind === "complexity" ||
    /\b(?:complexity|big\s*o|time|space|faster|optimi[sz]e|brute\s*force|o\(n|o\(log)\b/i.test(
      msg,
    )
  ) {
    if (!analysis) {
      return `Share your problem statement on the left first so I can hint at how to cut down its time and space complexity.`;
    }
    return [
      `### Complexity Hint · ${analysis.pattern}`,
      `- **Constraint target:** ${analysis.constraints.join(" · ")}`,
      `- **Intuition:** ${analysis.hints[0].text}`,
      `- **Trade-off clue:** ${analysis.hints[1]?.text ?? analysis.hints[0].text}`,
      `**Next question:** ${analysis.guidingQuestions[0]}`,
    ].join("\n\n");
  }

  // 5. Invariant / concept / why questions
  if (/\b(?:invariant|why|how does|concept|pattern|constraints?|explain|floor|mid)\b/i.test(msg)) {
    if (!analysis) {
      return `Paste your **Problem Statement** on the left so I can tailor the invariant and concept hints to your exact problem.`;
    }
    return [
      `### Core Concept Hint (${analysis.pattern})`,
      analysis.hints[1]?.text ?? analysis.hints[0].text,
      `**Think about:** ${analysis.guidingQuestions[1] ?? analysis.guidingQuestions[0]}`,
    ].join("\n\n");
  }

  // 6. Default progressive hint response
  if (!analysis) {
    return `Paste any **Problem Statement** in the box on the left (or pick one of the sample pills) and click **Analyze for Hints ✦** — then I’ll walk you through progressive hints without spoiling the solution.`;
  }

  const assistantTurns = (req.history ?? []).filter(
    (m) => m.role === "assistant",
  ).length;
  const idx = Math.min(
    analysis.hints.length - 1,
    Math.max(hintsUsed, assistantTurns) % analysis.hints.length,
  );
  const chosen = analysis.hints[idx];
  const question =
    analysis.guidingQuestions[idx % analysis.guidingQuestions.length];

  return [
    `### Hint 0${chosen.level} · ${chosen.label}`,
    chosen.text,
    `**Your next step:** ${question}`,
  ].join("\n\n");
}
