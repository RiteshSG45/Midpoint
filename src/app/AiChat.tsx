"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  isExplicitHintRequest,
  MAX_AI_HINTS,
  type ChatMode,
  type ChatRequest,
  type RequestKind,
} from "../lib/aiCoach";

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
    label: "Get a hint",
    prompt: "Give me a helpful hint for my next step on this problem.",
    kind: "hint",
  },
  {
    label: "Check my pointers",
    prompt:
      "Check my current Range Sketch pointers and Trace Notebook rows. Am I on the right track?",
  },
  {
    label: "Why floor((low + high) / 2)?",
    prompt:
      "Why do we compute mid = floor((low + high) / 2), and why update low = mid + 1 or high = mid - 1?",
  },
  {
    label: "Solve + JS code",
    prompt:
      "Walk me through the full trace table for target 31 and show a clean JavaScript binarySearch(arr, target) implementation.",
    mode: "solve",
    kind: "solve",
  },
];

function formatModelLabel(model?: string): string {
  if (!model) return "Gemini";
  if (model === "gemini-4-hydrogen") return "Gemini 4 Hydrogen";
  if (model === "gemini-3.5-flash-lite") return "Gemini 3.5 Flash-Lite";
  if (model === "gemini-3.1-flash-lite") return "Gemini 3.1 Flash-Lite";
  return model;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;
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
    } else {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`}>{token.slice(2, -2)}</strong>,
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

function RichMessage({ text }: { text: string }) {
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
      const isBulletList = lines.every((l) => /^\s*(?:[-*]|\d+\.)\s+/.test(l));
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
      } else if (isBulletList) {
        blocks.push(
          <ul className="ai-list" key={`ul-${blockIdx++}`}>
            {lines.map((line, i) => (
              <li key={i}>
                {renderInline(
                  line.replace(/^\s*(?:[-*]|\d+\.)\s+/, ""),
                  `li-${blockIdx}-${i}`,
                )}
              </li>
            ))}
          </ul>,
        );
      } else if (lines.length === 1 && /^#{1,4}\s+/.test(lines[0])) {
        blocks.push(
          <h4 className="ai-heading" key={`h-${blockIdx++}`}>
            {renderInline(
              lines[0].replace(/^#{1,4}\s+/, ""),
              `h-${blockIdx}`,
            )}
          </h4>,
        );
      } else {
        blocks.push(
          <p key={`p-${blockIdx++}`}>
            {lines.map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {renderInline(line, `p-${blockIdx}-${i}`)}
              </span>
            ))}
          </p>,
        );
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
}

const KEY_STORAGE = "midpoint.userGeminiKey";

export function AiChat({
  workspace,
  aiHintsUsed,
  onAiHintsChange,
  onSwitchToGraded,
}: {
  workspace: ChatRequest["workspace"];
  aiHintsUsed: number;
  onAiHintsChange: (count: number) => void;
  onSwitchToGraded?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [chatMode, setChatMode] = useState<ChatMode>("guide");
  const [streaming, setStreaming] = useState(false);
  const [err, setErr] = useState("");
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [customKey, setCustomKey] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stickToBottom = useRef(true);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(KEY_STORAGE);
      if (saved) setCustomKey(saved);
    } catch {
      // sessionStorage unavailable
    }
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
    target.style.height = Math.min(target.scrollHeight, 140) + "px";
  }

  function saveCustomKey(nextKey: string) {
    const trimmed = nextKey.trim();
    setCustomKey(trimmed);
    try {
      if (trimmed) window.sessionStorage.setItem(KEY_STORAGE, trimmed);
      else window.sessionStorage.removeItem(KEY_STORAGE);
    } catch {
      // sessionStorage unavailable
    }
  }

  const pins = workspace?.pointers;
  const pointerSummary = pins
    ? `Low ${pins.Low ?? "–"} · Mid ${pins.Mid ?? "–"} · High ${pins.High ?? "–"}`
    : "No pointers";
  const filledRows =
    workspace?.notebook?.rows.filter((r) => r.some((c) => c.trim() !== ""))
      .length ?? 0;

  function clearChat() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setMessages([]);
    setInteractionId(null);
    setErr("");
    stickToBottom.current = true;
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function stopStream() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }

  const hintsRemaining = Math.max(0, MAX_AI_HINTS - aiHintsUsed);
  const hintsExhausted = hintsRemaining === 0;

  async function sendMessage(
    overrideText?: string,
    overrideMode?: ChatMode,
    overrideKind?: RequestKind,
  ) {
    const text = (overrideText ?? input).trim();
    if (!text || streaming) return;
    const activeMode = overrideMode ?? chatMode;
    if (overrideMode) setChatMode(overrideMode);

    if (overrideKind === "hint" && hintsExhausted) {
      setErr(
        "You have used all 2 hints (2/2). Ask Gemini any question or switch to Solve & explain to keep working through the problem.",
      );
      return;
    }

    const requestKind: RequestKind =
      overrideKind ??
      (activeMode === "solve"
        ? "solve"
        : isExplicitHintRequest(text) && !hintsExhausted
          ? "hint"
          : "chat");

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
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (customKey.trim()) {
        headers["x-gemini-api-key"] = customKey.trim();
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          chatMode: activeMode,
          requestKind,
          aiHintsUsed,
          previousInteractionId: interactionId,
          history: historyForApi,
          workspace,
        }),
      });

      if (!res.ok) {
        let message = "Unable to reach Gemini AI right now.";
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
          if (typeof payload.hintsUsed === "number") {
            onAiHintsChange(payload.hintsUsed);
          }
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
          if (payload.interactionId) {
            setInteractionId(payload.interactionId);
          }
          if (typeof payload.hintsUsed === "number") {
            onAiHintsChange(payload.hintsUsed);
          }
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

  return (
    <div className="ai-chat">
      <div className="ai-toolbar">
        <div
          className="ai-style-toggle"
          role="group"
          aria-label="Gemini coaching style"
        >
          <button
            type="button"
            aria-pressed={chatMode === "guide"}
            disabled={streaming}
            onClick={() => setChatMode("guide")}
          >
            Guide &amp; Ask
          </button>
          <button
            type="button"
            aria-pressed={chatMode === "solve"}
            disabled={streaming}
            onClick={() => setChatMode("solve")}
          >
            Solve &amp; explain
          </button>
        </div>
        <div className="ai-toolbar-meta">
          <button
            type="button"
            className={"ai-hint-btn " + (hintsExhausted ? "is-exhausted" : "")}
            disabled={streaming || hintsExhausted}
            onClick={() =>
              sendMessage(
                "Give me a targeted hint for my current step without spoiling the final answer.",
                "guide",
                "hint",
              )
            }
            title={
              hintsExhausted
                ? "All 2 hints used for this run — ask AI to solve or check your work"
                : `Use 1 of ${MAX_AI_HINTS} allowed hints`
            }
          >
            {hintsExhausted
              ? `Hints 2/2 used`
              : `Get Hint (${hintsRemaining} left)`}
          </button>
          <span className="ai-context-pill" title="Live state shared with Gemini">
            {pointerSummary}
            {filledRows > 0 ? ` · ${filledRows} trace` : ""}
          </span>
          <button
            type="button"
            className={"ai-clear " + (customKey ? "ai-key-active" : "")}
            onClick={() => setShowKeyPanel((v) => !v)}
            aria-expanded={showKeyPanel}
            title="Optional personal Gemini API key"
          >
            {customKey ? "Own key" : "API key"}
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              className="ai-clear"
              onClick={clearChat}
              title="Clear AI conversation"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {showKeyPanel && (
        <div className="ai-keypanel">
          <label htmlFor="custom-gemini-key">
            Optional personal Gemini API key (uses synced server quota by default)
          </label>
          <div className="ai-keyrow">
            <input
              id="custom-gemini-key"
              type="password"
              autoComplete="off"
              placeholder="Paste AIza... key for your own Google account quota"
              value={customKey}
              onChange={(e) => saveCustomKey(e.target.value)}
            />
            {customKey && (
              <button
                type="button"
                className="ai-clear"
                onClick={() => saveCustomKey("")}
              >
                Use default
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className="feed ai-feed"
        ref={feedRef}
        onScroll={handleFeedScroll}
        role="log"
        aria-live="polite"
      >
        <div className="bubble ai-welcome">
          <label>
            Midpoint AI <small className="gemini-tag">Gemini</small>
          </label>
          <p>
            Ask any question about binary search, test your{" "}
            <strong>Range Sketch</strong> pointers or{" "}
            <strong>Trace Notebook</strong>, or switch to{" "}
            <strong>Solve &amp; explain</strong> for a full step-by-step
            walkthrough and JavaScript code. Synced with your Gemini quota —
            unlimited practice questions.
          </p>
        </div>

        {messages.length === 0 && (
          <div className="ai-starters" aria-label="Suggested questions">
            {STARTER_PROMPTS.map((item) => {
              const disabledHint = item.kind === "hint" && hintsExhausted;
              return (
                <button
                  key={item.label}
                  type="button"
                  className="ai-chip"
                  disabled={streaming || disabledHint}
                  onClick={() =>
                    sendMessage(item.prompt, item.mode, item.kind)
                  }
                >
                  {disabledHint ? "Hints used (2/2)" : item.label}
                </button>
              );
            })}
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
                  {formatModelLabel(m.model)} ·{" "}
                  {m.kind === "hint"
                    ? "Hint"
                    : m.mode === "solve"
                      ? "Solve"
                      : "Coach"}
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
                Gemini is thinking…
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

      <div className="dock ai-dock">
        <label htmlFor="ai-chat-input">Ask Gemini AI</label>
        <textarea
          id="ai-chat-input"
          ref={textareaRef}
          rows={2}
          maxLength={4000}
          value={input}
          disabled={streaming}
          placeholder="Ask anything about binary search, midpoints, your pointers, or how to solve 31…"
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
            {streaming
              ? "Streaming from Gemini…"
              : hintsExhausted
                ? "2/2 hints used · Chat & Solve stay open"
                : `${hintsRemaining}/2 hints left · Shift + Enter for new line`}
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
                Ask AI <span>✦</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {onSwitchToGraded && (
        <div className="solutionrow ai-footer-row">
          <small>Ready to verify your explanation in 3 turns?</small>
          <button
            type="button"
            className="ask-ai-link"
            onClick={onSwitchToGraded}
          >
            Open Graded Practice →
          </button>
        </div>
      )}
    </div>
  );
}
