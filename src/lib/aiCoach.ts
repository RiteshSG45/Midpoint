import { z } from "zod";
import {
  analyzeProblemStatement,
  generateHintReply,
  type LanguageId,
  type ProblemAnalysis,
} from "./hintEngine";

export type ChatMode = "guide" | "check";
export type RequestKind = "chat" | "hint" | "check";

export const chatRequestSchema = z
  .object({
    message: z.string().trim().min(1).max(4000),
    chatMode: z.enum(["guide", "check"]).default("guide"),
    requestKind: z.enum(["chat", "hint", "check"]).default("chat"),
    problemStatement: z.string().trim().max(8000).optional(),
    language: z
      .enum(["general", "python", "java", "cpp", "javascript"])
      .optional(),
    analysisSummary: z.string().trim().max(3000).optional(),
    hintsUnlocked: z.number().int().min(0).max(3).default(0),
    history: z
      .array(
        z
          .object({
            role: z.enum(["user", "assistant"]),
            text: z.string().max(6000),
          })
          .strict(),
      )
      .max(24)
      .optional(),
    workspace: z
      .object({
        attempt: z.string().max(6000).optional(),
        pointers: z
          .object({
            Low: z.number().int().min(0).max(8).nullable(),
            Mid: z.number().int().min(0).max(8).nullable(),
            High: z.number().int().min(0).max(8).nullable(),
          })
          .optional(),
        notebook: z
          .object({
            rows: z.array(z.array(z.string().max(12)).max(4)).max(9),
            index: z.string().max(12),
            count: z.string().max(12),
          })
          .optional(),
        socraticTurns: z.number().int().min(0).max(3).optional(),
        hintsUsed: z.number().int().min(0).max(2).optional(),
        done: z.boolean().optional(),
        codeLabSource: z.string().max(8000).optional(),
      })
      .optional(),
  })
  .strict();

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export function runMidpointHintCoach(body: ChatRequest): {
  reply: string;
  analysis: ProblemAnalysis | null;
  requestKind: RequestKind;
} {
  const effectiveKind: RequestKind =
    body.requestKind !== "chat"
      ? body.requestKind
      : body.chatMode === "check"
        ? "check"
        : "chat";

  const statement = body.problemStatement?.trim() || "";
  const analysis =
    statement.length >= 10
      ? analyzeProblemStatement(statement, body.language as LanguageId | undefined)
      : null;

  const reply = generateHintReply({
    message: body.message,
    chatMode: body.chatMode,
    requestKind: effectiveKind,
    problemStatement: statement,
    language: body.language,
    analysis,
    hintsUnlocked: body.hintsUnlocked,
    history: body.history,
    workspace: body.workspace,
  });

  return { reply, analysis, requestKind: effectiveKind };
}
