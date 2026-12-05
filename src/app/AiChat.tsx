"use client";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import type {
  ChatMode,
  ChatRequest,
  HintDepth,
  RequestKind,
} from "../lib/aiCoach";
import type { LanguageId } from "../lib/analyzer";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  mode?: ChatMode;
  kind?: RequestKind;
  model?: string;
}

const STARTER_PROMPTS: {
  label: string;
  prompt: string;
  mode?: ChatMode;
  kind?: RequestKind;
}[] = [
  {
    label: "Next hint",
    prompt:
      "Give me a targeted hint for my next step on this problem without giving away the full solution.",
    kind: "hint",
  },
  {
    label: "Check attempt",
    prompt:
      "Review my current attempt and let me know what looks right, what is missing, and one hint to improve it.",
    mode: "check",
    kind: "check",
  },
  {
    label: "Complexity check",
    prompt:
      "Analyze the time and space complexity trade-offs for this problem without revealing full solution code.",
    kind: "complexity",
  },
  {
    label: "Dry-run trace",
    prompt:
      "Walk me through a tiny 3-element dry run showing how the key state variables update step by step.",
    kind: "dry-run",
  },
  {
    label: "Adversarial tests",
    prompt:
      "Give me 3-4 tricky edge-case or adversarial inputs that often break naive solutions on this problem.",
    kind: "tests",
  },
];

const HINT_DEPTHS: { id: HintDepth; label: string }[] = [
  { id: "nudge", label: "Subtle" },
  { id: "focused", label: "Focused" },
  { id: "guided", label: "Guided" },
];

function formatKindLabel(kind?: RequestKind, mode?: ChatMode): string {
  if (kind === "complexity") return "Complexity Lab";
  if (kind === "dry-run") return "Dry Run";
  if (kind === "tests") return "Test Cases";
  if (kind === "check" || mode === "check") return "Attempt Check";
  return "Hint Coach";
}

function formatModelLabel(model?: string): string {
  if (!model || model === "Midpoint AI") return "Local Engine";
  return model.replace(/^Midpoint AI\s*·\s*/, "");
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;
  let last = 0;
  let idx = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    const token = match[0];
    if (token.startsWith("`")) {
      parts.push(
        <code key={`${keyPrefix}-c-${idx++}`}>{token.slice(1, -1)}</code>,
      );
    } else if (token.startsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`}>{token.slice(2, -2)}</strong>,
      );
    } else {
      parts.push(
        <em key={`${keyPrefix}-i-${idx++}`}>{token.slice(1, -1)}</em>,
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  }
  return (
    <div className="ai-codeblock">
      <div className="ai-codehead">
        <span>{lang || "code"}</span>
        <button type="button" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

const RichMessage = memo(function RichMessage({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const fence = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let last = 0;
  let blockIdx = 0;
  let match: RegExpExecArray | null;

  function pushTextSegment(segment: string) {
    const paragraphs = segment
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const para of paragraphs) {
      const lines = para.split("\n");
      const isTable =
        lines.length >= 2 &&
        lines[0].includes("|") &&
        /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[1]);

      if (isTable) {
        const headers = parseTableCells(lines[0]);
        const rows = lines.slice(2).map(parseTableCells);
        blocks.push(
          <div className="ai-tablewrap" key={`tbl-${blockIdx++}`}>
            <table>
              <thead>
                <tr>
                  {headers.map((h, i) => (
                    <th key={i}>{renderInline(h, `th-${blockIdx}-${i}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>
                        {renderInline(cell, `td-${blockIdx}-${rIdx}-${cIdx}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }

      let cursor = 0;
      while (cursor < lines.length) {
        const line = lines[cursor];
        if (/^#{1,4}\s+/.test(line)) {
          blocks.push(
            <h4 className="ai-heading" key={`h-${blockIdx++}`}>
              {renderInline(line.replace(/^#{1,4}\s+/, ""), `h-${blockIdx}`)}
            </h4>,
          );
          cursor++;
        } else if (/^\s*(?:[-*]|\d+\.)\s+/.test(line)) {
          const listItems: string[] = [];
          while (
            cursor < lines.length &&
            /^\s*(?:[-*]|\d+\.)\s+/.test(lines[cursor])
          ) {
            listItems.push(
              lines[cursor].replace(/^\s*(?:[-*]|\d+\.)\s+/, ""),
            );
            cursor++;
          }
          blocks.push(
            <ul className="ai-list" key={`ul-${blockIdx++}`}>
              {listItems.map((item, i) => (
                <li key={i}>{renderInline(item, `li-${blockIdx}-${i}`)}</li>
              ))}
            </ul>,
          );
        } else {
          const textLines: string[] = [];
          while (
            cursor < lines.length &&
            !/^#{1,4}\s+/.test(lines[cursor]) &&
            !/^\s*(?:[-*]|\d+\.)\s+/.test(lines[cursor])
          ) {
            textLines.push(lines[cursor]);
            cursor++;
          }
          blocks.push(
            <p key={`p-${blockIdx++}`}>
              {textLines.map((tl, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {renderInline(tl, `p-${blockIdx}-${i}`)}
                </span>
              ))}
            </p>,
          );
        }
      }
    }
  }

  while ((match = fence.exec(text)) !== null) {
    if (match.index > last) pushTextSegment(text.slice(last, match.index));
    blocks.push(
      <CodeBlock
        key={`code-${blockIdx++}`}
        lang={match[1]}
        code={match[2].replace(/\n$/, "")}
      />,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) pushTextSegment(text.slice(last));

  return <div className="ai-rich">{blocks}</div>;
});

export function AiChat({
  problemStatement,
  problemTitle,
  language,
  analysisSummary,
  hintsUnlocked,
  workspace,
  quickPrompt,
}: {
  problemStatement?: string;
  problemTitle?: string;
  language?: LanguageId;
  analysisSummary?: string;
  hintsUnlocked: number;
  workspace: ChatRequest["workspace"];
  quickPrompt?: {
    id: number;
    text: string;
    kind?: RequestKind;
    mode?: ChatMode;
  } | null;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [chatMode, setChatMode] = useState<ChatMode>("guide");
  const [hintDepth, setHintDepth] = useState<HintDepth>("focused");
  const [streaming, setStreaming] = useState(false);
  const [err, setErr] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stickToBottom = useRef(true);
  const lastQuickPromptId = useRef<number | null>(null);

  useEffect(() => {
    if (!quickPrompt || quickPrompt.id === lastQuickPromptId.current) return;
    lastQuickPromptId.current = quickPrompt.id;
    void sendMessage(quickPrompt.text, quickPrompt.mode, quickPrompt.kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickPrompt]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const el = feedRef.current;
    if (!el || !stickToBottom.current) return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [messages, streaming]);

  function handleFeedScroll() {
    const el = feedRef.current;
    if (!el) return;
    stickToBottom.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 64;
  }

  function resizeTextarea(target: HTMLTextAreaElement) {
    target.style.height = "auto";
    target.style.height = Math.min(target.scrollHeight, 130) + "px";
  }

  function clearChat() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setMessages([]);
    setErr("");
    stickToBottom.current = true;
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function stopStream() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }

  async function sendMessage(
    overrideText?: string,
    overrideMode?: ChatMode,
    overrideKind?: RequestKind,
  ) {
    const text = (overrideText ?? input).trim();
    if (!text || streaming) return;
    const activeMode = overrideMode ?? chatMode;
    if (overrideMode) setChatMode(overrideMode);

    const requestKind: RequestKind =
      overrideKind ?? (activeMode === "check" ? "check" : "chat");

    stickToBottom.current = true;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const historyForApi = messages.map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: assistantId,
        role: "assistant",
        text: "",
        mode: activeMode,
        kind: requestKind,
      },
    ]);
    if (!overrideText) {
      setInput("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    }
    setErr("");
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          chatMode: activeMode,
          requestKind,
          hintDepth,
          problemStatement: problemStatement?.trim() || undefined,
          language,
          analysisSummary: analysisSummary?.trim() || undefined,
          hintsUnlocked,
          history: historyForApi,
          workspace,
        }),
      });

      if (!res.ok) {
        let message = "Unable to reach Midpoint AI right now.";
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {
          // ignore non-json error body
        }
        throw new Error(message);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Streaming response unavailable.");

      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";
      let resolvedModel: string | undefined;
      let receivedTerminalError = false;

      const processEventBlock = (rawEvent: string) => {
        const dataLine = rawEvent
          .split("\n")
          .find((line) => line.startsWith("data: "));
        if (!dataLine) return;
        const payload = JSON.parse(dataLine.slice(6));
        if (payload.type === "meta" && payload.model) {
          resolvedModel = payload.model;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    model: resolvedModel,
                    kind: payload.requestKind ?? m.kind,
                  }
                : m,
            ),
          );
        } else if (payload.type === "delta" && payload.text) {
          accumulated += payload.text;
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, text: snapshot, model: resolvedModel }
                : m,
            ),
          );
        } else if (payload.type === "done") {
          if (payload.model) {
            resolvedModel = payload.model;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, model: resolvedModel } : m,
              ),
            );
          }
        } else if (payload.type === "error") {
          receivedTerminalError = true;
          throw new Error(payload.error || "Gemini stream error.");
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const rawEvent of events) {
          processEventBlock(rawEvent);
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        for (const rawEvent of buffer.split("\n\n")) {
          if (rawEvent.trim()) processEventBlock(rawEvent);
        }
      }

      if (!accumulated.trim() && !receivedTerminalError) {
        throw new Error("Gemini did not send any text. Please try again.");
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantId && !m.text.trim())),
        );
      } else {
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantId && !m.text.trim())),
        );
        setErr(
          e instanceof Error
            ? e.message
            : "Connection interrupted while chatting with Gemini.",
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStreaming(false);
      }
    }
  }

  const hasAttempt = Boolean(workspace?.attempt?.trim());
  const activeContextLabel = problemTitle
    ? `${problemTitle}${hasAttempt ? " · Draft attached" : ""}`
    : "Paste a problem on the left to ground hints";

  return (
    <div className="ai-chat">
      <div className="ai-toolbar">
        <div
          className="ai-style-toggle"
          role="group"
          aria-label="Coaching mode"
        >
          <button
            type="button"
            aria-pressed={chatMode === "guide"}
            disabled={streaming}
            onClick={() => setChatMode("guide")}
          >
            Hint Coach
          </button>
          <button
            type="button"
            aria-pressed={chatMode === "check"}
            disabled={streaming}
            onClick={() => setChatMode("check")}
          >
            Check Attempt
          </button>
        </div>
        <div className="ai-toolbar-meta">
          <div className="ai-depth-group" role="group" aria-label="Hint depth">
            {HINT_DEPTHS.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={hintDepth === d.id}
                disabled={streaming}
                onClick={() => setHintDepth(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              className="ai-clear"
              onClick={clearChat}
              title="Clear conversation"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div
        className="feed ai-feed"
        ref={feedRef}
        onScroll={handleFeedScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="AI Hint Coach conversation"
      >
        <div className="bubble ai-welcome">
          <label>
            Midpoint AI <small className="gemini-tag">Gemini · Hint-First Coach</small>
          </label>
          <p>
            Submit any <strong>Problem Statement</strong> on the left. Powered by{" "}
            <strong>Midpoint AI with Gemini</strong>, I give{" "}
            <strong>personalized hints</strong> (never full solutions), clarify
            constraints, and inspect your own draft or pointers so you solve it
            yourself.
          </p>
        </div>

        {messages.length === 0 && (
          <div className="ai-starters" aria-label="Suggested hint prompts">
            {STARTER_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="ai-chip"
                disabled={streaming}
                onClick={() => sendMessage(item.prompt, item.mode, item.kind)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={"bubble " + (m.role === "user" ? "learner" : "ai-reply")}
          >
            <label>
              {m.role === "user" ? "You" : "Midpoint AI"}
              {m.role === "assistant" && (
                <small className="gemini-tag">
                  {formatModelLabel(m.model)} · {formatKindLabel(m.kind, m.mode)}
                </small>
              )}
            </label>
            {m.role === "user" ? (
              <p>{m.text}</p>
            ) : m.text ? (
              <RichMessage text={m.text} />
            ) : (
              <p className="thinking" role="status">
                <span aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                Thinking through a hint…
              </p>
            )}
          </div>
        ))}
      </div>

      {err && (
        <div role="alert" className="warn">
          {err}
        </div>
      )}

      {messages.length > 0 && (
        <div className="ai-quick-actions" aria-label="Quick coaching tools">
          {STARTER_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              className="ai-quick-pill"
              disabled={streaming}
              onClick={() => sendMessage(item.prompt, item.mode, item.kind)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <div className="dock ai-dock">
        <label htmlFor="ai-chat-input">Ask for a hint or check your idea</label>
        <textarea
          id="ai-chat-input"
          ref={textareaRef}
          rows={2}
          maxLength={4000}
          value={input}
          disabled={streaming}
          placeholder="Ask about a constraint, share your approach, or request a hint…"
          onChange={(e) => {
            setInput(e.target.value);
            resizeTextarea(e.target);
          }}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              sendMessage();
            }
          }}
        />
        <div className="sendrow">
          <small>
            {streaming ? "Streaming hint…" : activeContextLabel}
          </small>
          <div className="ai-send-actions">
            {streaming ? (
              <button
                type="button"
                className="reset ai-stop"
                onClick={stopStream}
              >
                Stop
              </button>
            ) : (
              <button
                type="button"
                className="primary"
                disabled={!input.trim()}
                onClick={() => sendMessage()}
              >
                Get Hint <span>✦</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
