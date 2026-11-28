import { useEffect, useRef, useState } from "react";
import api from "../api/api";

const QUICK_PROMPTS = [
  {
    label: "Explore projects",
    prompt: "Recommend top approved projects and templates in VibeSite Marketplace.",
  },
  {
    label: "Stacks & setup",
    prompt: "Show frameworks, tech stacks, or setup details available in listings.",
  },
  {
    label: "Marketplace guide",
    prompt: "How do publishing, free vs paid listings, purchasing, and Studio work?",
  },
];

function getPageQuickPrompts(pageContext) {
  const page = pageContext?.page || "home";
  const listingLabel =
    pageContext?.listingTitle || pageContext?.listingSlug || "this listing";

  if (page === "listing-detail") {
    return [
      {
        label: "Summarize app",
        prompt: `Summarize features, pricing, and stack details for ${listingLabel}.`,
      },
      {
        label: "Tech & setup",
        prompt: `What tech stack and setup steps are needed for ${listingLabel}?`,
      },
      ...QUICK_PROMPTS.slice(0, 1),
    ];
  }

  if (page === "checkout" || page === "purchases") {
    return [
      {
        label: "Licence rights",
        prompt: "Explain licensing and commercial usage rules for VibeSite items.",
      },
      {
        label: "After purchase",
        prompt: "How do I download or open a project in Studio after purchase?",
      },
      ...QUICK_PROMPTS.slice(0, 1),
    ];
  }

  if (page === "publish" || page === "seller-dashboard" || page === "admin") {
    return [
      {
        label: "Publish checklist",
        prompt: "What makes a strong VibeSite Marketplace listing and how does publishing work?",
      },
      ...QUICK_PROMPTS.slice(0, 2),
    ];
  }

  return QUICK_PROMPTS;
}

function isAbortLikeError(err) {
  return (
    err?.name === "AbortError" ||
    err?.name === "CanceledError" ||
    err?.code === "ERR_CANCELED"
  );
}

function extractErrorMessage(err) {
  const data = err?.response?.data;
  if (typeof data?.error === "string" && data.error.trim()) return data.error;
  if (typeof data?.error?.message === "string" && data.error.message.trim()) {
    return data.error.message;
  }
  if (typeof data?.message === "string" && data.message.trim()) return data.message;
  if (typeof err?.message === "string" && err.message.trim()) return err.message;
  return "Unable to reach BoT right now.";
}

async function postRag(path, payload, signal) {
  if (api && typeof api.post === "function") {
    try {
      const res = await api.post(path, payload, { signal });
      return res?.data ?? {};
    } catch (err) {
      if (isAbortLikeError(err)) throw err;
      if (err?.response) throw err;
    }
  }

  const base =
    (typeof api?.defaults?.baseURL === "string" && api.defaults.baseURL) ||
    (typeof window !== "undefined" ? window.location.origin : "");
  const fullUrl = `${String(base).replace(/\/+$/, "")}${path}`;

  const response = await fetch(fullUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Request failed (${response.status})`);
  }
  return data;
}

// Fix split Markdown links like `[text]\n(/path)` so they parse as one link
function normalizeMarkdown(raw) {
  return String(raw || "")
    .replace(/\r\n/g, "\n")
    .replace(/(\[[^\]]+\])\s*\n\s*(\([^)\s]+\))/g, "$1$2");
}

function splitTableCells(line) {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  const cells = splitTableCells(line);
  return (
    cells.length > 0 &&
    cells.every((cell) => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, "")))
  );
}

function renderInlineMarkdown(text, keyPrefix = "inl") {
  const tokenPattern =
    /(\[[^\]]+\]\([^)\s]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  const parts = String(text || "").split(tokenPattern).filter(Boolean);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      const isExternal = /^https?:\/\//i.test(href);
      return (
        <a
          key={key}
          href={href}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          style={{
            color: "#a5b4fc",
            textDecoration: "underline",
            textUnderlineOffset: "2px",
            overflowWrap: "anywhere",
          }}
        >
          {renderInlineMarkdown(label, `${key}-lbl`)} </a> ); }  if (/^`[^`]+`$/.test(part)) {
      return (
        <code
          key={key}
          style={{
            padding: "1px 5px",
            borderRadius: "6px",
            background: "rgba(255, 255, 255, 0.1)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            color: "#e0e7ff",
            fontSize: "11px",
            fontFamily:
              'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            overflowWrap: "anywhere",
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return (
        <strong key={key} style={{ fontWeight: 700, color: "#ffffff" }}>
          {renderInlineMarkdown(part.slice(2, -2), `${key}-b`)}
        </strong>
      );
    }

    if (/^\*[^*\n]+\*$/.test(part)) {
      return (
        <em key={key} style={{ fontStyle: "italic", color: "#f8fafc" }}>
          {renderInlineMarkdown(part.slice(1, -1), `${key}-em`)}
        </em>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

function FormattedBotMessage({ text }) {
  const lines = normalizeMarkdown(text).split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr-${i}`}
          style={{
            border: "none",
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            margin: "8px 0",
          }}
        />
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;

      blocks.push(
        <pre
          key={`code-${i}`}
          style={{
            margin: "6px 0",
            padding: "10px 12px",
            borderRadius: "12px",
            background: "rgba(5, 5, 10, 0.85)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            overflowX: "auto",
            fontSize: "11px",
            lineHeight: 1.5,
            color: "#e2e8f0",
            fontFamily:
              'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          }}
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableCells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableCells(lines[i]));
        i += 1;
      }

      blocks.push(
        <div
          key={`tbl-${i}`}
          style={{
            width: "100%",
            overflowX: "auto",
            margin: "6px 0",
            borderRadius: "12px",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            background: "rgba(255, 255, 255, 0.02)",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "11px",
              lineHeight: 1.45,
              textAlign: "left",
            }}
          >
            <thead>
              <tr style={{ background: "rgba(99, 102, 241, 0.14)" }}>
                {headers.map((h, hIdx) => (
                  <th
                    key={`th-${i}-${hIdx}`}
                    style={{
                      padding: "7px 9px",
                      fontWeight: 600,
                      color: "#e0e7ff",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {renderInlineMarkdown(h, `th-${i}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={`tr-${i}-${rIdx}`}>
                  {headers.map((_, cIdx) => (
                    <td
                      key={`td-${i}-${rIdx}-${cIdx}`}
                      style={{
                        padding: "7px 9px",
                        color: "rgba(255, 255, 255, 0.88)",
                        borderBottom:
                          rIdx === rows.length - 1
                            ? "none"
                            : "1px solid rgba(255, 255, 255, 0.07)",
                        verticalAlign: "top",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {renderInlineMarkdown(row[cIdx] ?? "", `td-${i}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const fontSize = level === 1 ? "15px" : level === 2 ? "13.5px" : "12.5px";
      blocks.push(
        <div
          key={`h-${i}`}
          style={{
            fontSize,
            fontWeight: 700,
            color: "#ffffff",
            marginTop: "6px",
            marginBottom: "2px",
            overflowWrap: "anywhere",
          }}
        >
          {renderInlineMarkdown(headingMatch[2], `h-${i}`)}
        </div>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          style={{
            margin: "4px 0",
            padding: "6px 10px",
            borderLeft: "3px solid rgba(129, 140, 248, 0.65)",
            background: "rgba(99, 102, 241, 0.08)",
            borderRadius: "0 8px 8px 0",
            color: "rgba(255, 255, 255, 0.85)",
            overflowWrap: "anywhere",
          }}
        >
          {renderInlineMarkdown(quoteLines.join(" "), `q-${i}`)}
        </blockquote>
      );
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${i}`}
          style={{
            margin: "4px 0",
            paddingLeft: "18px",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
        >
          {items.map((item, idx) => (
            <li
              key={`li-${i}-${idx}`}
              style={{ overflowWrap: "anywhere" }}
            >
              {renderInlineMarkdown(item, `ul-${i}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          style={{
            margin: "4px 0",
            paddingLeft: "18px",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
        >
          {items.map((item, idx) => (
            <li
              key={`oli-${i}-${idx}`}
              style={{ overflowWrap: "anywhere" }}
            >
              {renderInlineMarkdown(item, `ol-${i}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !/^[-*_]{3,}$/.test(lines[i].trim()) &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">") &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(
        lines[i].includes("|") &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    blocks.push(
      <p
        key={`p-${i}`}
        style={{
          margin: "2px 0",
          overflowWrap: "anywhere",
        }}
      >
        {renderInlineMarkdown(paraLines.join(" "), `p-${i}`)}
      </p>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "4px",
        overflowWrap: "anywhere",
      }}
    >
      {blocks}
    </div>
  );
}

function BotIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </svg>
  );
}

export default function VibeRagWidget({ pageContext = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [threadId, setThreadId] = useState("");
  const [pendingInterrupt, setPendingInterrupt] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const abortRef = useRef(null);

  const quickPrompts = getPageQuickPrompts(pageContext);

  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pendingInterrupt, isLoading, isOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function applyServerPayload(data) {
    if (data?.ok === false) {
      throw new Error(
        typeof data?.error === "string"
          ? data.error
          : data?.error?.message || "BoT request failed."
      );
    }

    if (data?.threadId) {
      setThreadId(String(data.threadId));
    }

    if (data?.status === "interrupted") {
      const firstInterrupt = Array.isArray(data?.interrupts)
        ? data.interrupts[0]?.value
        : null;

      setPendingInterrupt({
        threadId: data?.threadId || threadId,
        reason:
          firstInterrupt?.reason ||
          data?.answer ||
          "Human confirmation is required to continue.",
      });
      return;
    }

    setPendingInterrupt(null);

    const rawSources = Array.isArray(data?.sources)
      ? data.sources
      : Array.isArray(data?.data?.sources)
      ? data.data.sources
      : [];

    setMessages((prev) => [
      ...prev,
      {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: "assistant",
        text:
          data?.answer ??
          data?.data?.answer ??
          data?.response ??
          "No response returned.",
        sources: rawSources,
        mode: data?.mode || "",
      },
    ]);
  }

  async function handleSend(customPrompt) {
    const rawQuery = String(customPrompt ?? input).trim();
    if (!rawQuery || isLoading) return;

    setError("");
    if (customPrompt === undefined) {
      setInput("");
    }

    const contextNote =
      pageContext?.page === "listing-detail" &&
      (pageContext?.listingTitle || pageContext?.listingSlug)
        ? ` (Viewing listing: "${
            pageContext.listingTitle || pageContext.listingSlug
          }")`
        : "";

    const userMsg = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: "user",
      text: rawQuery,
      sources: [],
    };

    const nextHistory = [...messages, userMsg].slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await postRag(
        "/api/marketplace/rag/chat",
        {
          message: `${rawQuery}${contextNote}`,
          threadId: threadId || undefined,
          history: nextHistory,
          topK: 5,
        },
        controller.signal
      );
      applyServerPayload(data);
    } catch (err) {
      if (isAbortLikeError(err)) return;
      setError(extractErrorMessage(err));
    } finally {
      if (abortRef.current === controller) {
        setIsLoading(false);
      }
    }
  }

  async function handleResumeInterrupt(approved) {
    if (!pendingInterrupt || isLoading) return;

    setError("");
    setIsLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await postRag(
        "/api/marketplace/rag/resume",
        {
          threadId: pendingInterrupt.threadId || threadId,
          resumeValue: approved ? "approve" : "reject",
        },
        controller.signal
      );
      applyServerPayload(data);
    } catch (err) {
      if (isAbortLikeError(err)) return;
      setError(extractErrorMessage(err));
    } finally {
      if (abortRef.current === controller) {
        setIsLoading(false);
      }
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    handleSend();
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: "20px",
        right: "20px",
        zIndex: 2147483647,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: "#ffffff",
      }}
    >
      {isOpen && (
        <div
          style={{
            marginBottom: "14px",
            width: isExpanded
              ? "min(680px, calc(100vw - 32px))"
              : "min(440px, calc(100vw - 32px))",
            height: isExpanded ? "min(760px, 80vh)" : "min(590px, 82vh)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            borderRadius: "24px",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            background:
              "linear-gradient(180deg, rgba(16, 16, 26, 0.98) 0%, rgba(8, 8, 13, 0.99) 100%)",
            boxShadow:
              "0 24px 80px rgba(0, 0, 0, 0.88), 0 0 0 1px rgba(99, 102, 241, 0.22)",
            backdropFilter: "blur(20px)",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 16px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
              background:
                "linear-gradient(90deg, rgba(99, 102, 241, 0.16) 0%, rgba(13, 13, 20, 0.95) 55%, rgba(139, 92, 246, 0.14) 100%)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  position: "relative",
                  width: "40px",
                  height: "40px",
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 8px 20px rgba(99, 102, 241, 0.35)",
                  color: "#ffffff",
                }}
              >
                <BotIcon size="{20}"/>
                <span
                  style={{
                    position: "absolute",
                    bottom: "-2px",
                    right: "-2px",
                    width: "10px",
                    height: "10px",
                    borderRadius: "999px",
                    backgroundColor: "#34d399",
                    border: "2px solid #0d0d14",
                  }}
                />
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "14px", fontWeight: 700, color: "#fff" }}>
                    BoT
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 600,
                      padding: "2px 8px",
                      borderRadius: "999px",
                      color: "#c7d2fe",
                      backgroundColor: "rgba(99, 102, 241, 0.18)",
                      border: "1px solid rgba(129, 140, 248, 0.3)",
                    }}
                  >
                    VibeSite AI
                  </span>
                </div>
                <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.55)", marginTop: "2px" }}>
                  Marketplace RAG &amp; Web Assistant
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                title={isExpanded ? "Compact view" : "Expand view"}
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "10px",
                  border: "1px solid transparent",
                  background: "transparent",
                  color: "rgba(255,255,255,0.65)",
                  cursor: "pointer",
                  fontSize: "12px",
                }}
              >
                {isExpanded ? "↙" : "↗"}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close BoT"
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "10px",
                  border: "1px solid transparent",
                  background: "transparent",
                  color: "rgba(255,255,255,0.65)",
                  cursor: "pointer",
                  fontSize: "15px",
                }}
              >
                ×
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            {messages.length === 0 ? (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  padding: "16px",
                }}
              >
                <div
                  style={{
                    width: "64px",
                    height: "64px",
                    borderRadius: "20px",
                    background:
                      "linear-gradient(135deg, rgba(99, 102, 241, 0.24), rgba(139, 92, 246, 0.16))",
                    border: "1px solid rgba(129, 140, 248, 0.35)",
                    color: "#a5b4fc",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "14px",
                    boxShadow: "0 12px 32px rgba(79, 70, 229, 0.22)",
                  }}
                >
                  <BotIcon size="{30}"/>
                </div>
                <div style={{ fontSize: "18px", fontWeight: 700, color: "#fff" }}>
                  Hi, I&apos;m BoT
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    lineHeight: 1.55,
                    color: "rgba(255,255,255,0.6)",
                    maxWidth: "280px",
                    marginTop: "6px",
                  }}
                >
                  {pageContext?.listingTitle
                    ? `Ask BoT about ${pageContext.listingTitle}, other VibeSite listings, or anything else.`
                    : "Ask about approved VibeSite projects, tech stacks, publishing, buying, or general topics."}
                </div>

                <div style={{ display: "flex", gap: "8px", marginTop: "18px", flexWrap: "wrap", justifyContent: "center" }}>
                  <span
                    style={{
                      fontSize: "10px",
                      color: "rgba(255,255,255,0.58)",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    Marketplace DB
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      color: "rgba(255,255,255,0.58)",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    Web Fallback
                  </span>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === "user";
                const sources = Array.isArray(msg.sources) ? msg.sources : [];
                return (
                  <div
                    key={msg.id}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: isUser ? "flex-end" : "flex-start",
                    }}
                  >
                    <div
                      style={{
                        maxWidth: isUser ? "86%" : "94%",
                        minWidth: 0,
                        whiteSpace: isUser ? "pre-wrap" : "normal",
                        borderRadius: "16px",
                        padding: "10px 14px",
                        fontSize: "12px",
                        lineHeight: 1.55,
                        color: isUser ? "#ffffff" : "rgba(255,255,255,0.92)",
                        background: isUser
                          ? "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)"
                          : "#141420",
                        border: isUser
                          ? "none"
                          : "1px solid rgba(255, 255, 255, 0.1)",
                      }}
                    >
                      {isUser ? msg.text : <FormattedBotMessage text={msg.text}/>}
                    </div>

                    {!isUser && msg.mode === "web_fallback" && (
                      <span
                        style={{
                          fontSize: "10px",
                          color: "#fcd34d",
                          marginTop: "4px",
                          paddingLeft: "4px",
                        }}
                      >
                        Web search / general knowledge
                      </span>
                    )}

                    {!isUser && sources.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "6px",
                          marginTop: "8px",
                          maxWidth: "94%",
                        }}
                      >
                        {sources.map((src, idx) => {
                          const href =
                            src?.url ||
                            (src?.slug ? `/marketplace/listings/${src.slug}` : "#");
                          const isExternal =
                            Boolean(src?.external) || String(href).startsWith("http");
                          return (
                            <a
                              key={src?.slug || src?.url || src?.title || idx}
                              href={href}
                              target={isExternal ? "_blank" : undefined}
                              rel={isExternal ? "noopener noreferrer" : undefined}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "11px",
                                fontWeight: 500,
                                color: "#c7d2fe",
                                background: "rgba(99, 102, 241, 0.14)",
                                border: "1px solid rgba(129, 140, 248, 0.3)",
                                borderRadius: "10px",
                                padding: "4px 10px",
                                textDecoration: "none",
                                overflowWrap: "anywhere",
                              }}
                            >
                              <span>{src?.title || src?.slug || "Source"}</span>
                              <span>↗</span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {pendingInterrupt && (
              <div
                style={{
                  padding: "12px",
                  borderRadius: "14px",
                  background: "rgba(245, 158, 11, 0.12)",
                  border: "1px solid rgba(251, 191, 36, 0.35)",
                  fontSize: "12px",
                  color: "#fde68a",
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: "4px" }}>
                  Human Confirmation Required
                </div>
                <div style={{ fontSize: "11px", color: "rgba(254, 243, 199, 0.85)", marginBottom: "10px" }}>
                  {pendingInterrupt.reason}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleResumeInterrupt(true)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "10px",
                      border: "none",
                      background: "#4f46e5",
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Continue
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleResumeInterrupt(false)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "10px",
                      border: "1px solid rgba(255,255,255,0.16)",
                      background: "rgba(255,255,255,0.06)",
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {isLoading && (
              <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)" }}>
                BoT is thinking...
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  padding: "10px 12px",
                  borderRadius: "12px",
                  background: "rgba(239, 68, 68, 0.14)",
                  border: "1px solid rgba(248, 113, 113, 0.35)",
                  color: "#fecaca",
                  fontSize: "12px",
                }}
              >
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick prompts */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              padding: "10px 16px 6px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0b0b12",
            }}
          >
            {quickPrompts.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={isLoading || Boolean(pendingInterrupt)}
                onClick={() => handleSend(chip.prompt)}
                style={{
                  padding: "5px 10px",
                  borderRadius: "10px",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  background: "rgba(255, 255, 255, 0.04)",
                  color: "rgba(255, 255, 255, 0.78)",
                  fontSize: "11px",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form onSubmit={handleSubmit} style={{ padding: "8px 16px 6px", background: "#0b0b12" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px 8px 14px",
                borderRadius: "16px",
                background: "#13131f",
                border: "1px solid rgba(129, 140, 248, 0.35)",
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask BoT anything..."
                disabled={isLoading || Boolean(pendingInterrupt)}
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  color: "#ffffff",
                  fontSize: "12px",
                }}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim() || Boolean(pendingInterrupt)}
                aria-label="Send message to BoT"
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "10px",
                  border: "none",
                  background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  opacity: isLoading || !input.trim() || Boolean(pendingInterrupt) ? 0.45 : 1,
                }}
              >
                <SendIcon/>
              </button>
            </div>
          </form>

          <div
            style={{
              padding: "4px 16px 12px",
              textAlign: "center",
              fontSize: "10px",
              color: "rgba(255, 255, 255, 0.42)",
              background: "#0b0b12",
            }}
          >
            BoT can make mistakes. Verify listing details before acting.
          </div>
        </div>
      )}

      {/* Floating Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "10px",
          padding: "9px 16px 9px 10px",
          borderRadius: "999px",
          border: "1px solid rgba(165, 180, 252, 0.38)",
          background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%)",
          color: "#ffffff",
          fontSize: "14px",
          fontWeight: 600,
          boxShadow: "0 12px 32px rgba(79, 70, 229, 0.45)",
          cursor: "pointer",
        }}
      >
        <span
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "999px",
            background: "rgba(255, 255, 255, 0.16)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <BotIcon size="{15}"/>
        </span>
        <span
          style={{
            width: "8px",
            height: "8px",
            borderRadius: "999px",
            background: "#34d399",
            boxShadow: "0 0 8px rgba(52, 211, 153, 0.9)",
          }}
        />
        <span>{isOpen ? "Hide BoT" : "Ask BoT"}</span>
      </button>
    </div>
  );
}