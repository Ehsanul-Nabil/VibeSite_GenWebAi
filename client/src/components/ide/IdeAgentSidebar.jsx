
// import React, { useEffect, useMemo, useRef, useState } from "react";
// import {
//   Sparkles,
//   Send,
//   Square,
//   CheckCircle2,
//   AlertTriangle,
//   Loader2,
//   WifiOff,
//   RotateCcw,
// } from "lucide-react";

// function formatInlineText(text = "") {
//   const parts = [];
//   const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
//   let lastIndex = 0;
//   let match;

//   while ((match = tokenRegex.exec(text)) !== null) {
//     if (match.index > lastIndex) {
//       parts.push(text.slice(lastIndex, match.index));
//     }
//     const token = match[0];
//     if (token.startsWith("**") && token.endsWith("**")) {
//       parts.push(
//         <strong key={`${match.index}-b`} className="font-semibold text-zinc-100">
//           {token.slice(2, -2)}
//         </strong>
//       );
//     } else if (token.startsWith("`") && token.endsWith("`")) {
//       parts.push(
//         <code
//           key={`${match.index}-c`}
//           className="px-1 py-0.5 rounded bg-zinc-800/90 text-indigo-300 font-mono text-[11px]"
//         >
//           {token.slice(1, -1)}
//         </code>
//       );
//     }
//     lastIndex = match.index + token.length;
//   }

//   if (lastIndex < text.length) {
//     parts.push(text.slice(lastIndex));
//   }

//   return parts.length > 0 ? parts : text;
// }

// function FormattedMarkdownBlock({ content = "", isStreaming = false }) {
//   const segments = useMemo(() => {
//     const raw = String(content || "");
//     const fenceRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)(?:```|$)/g;
//     const blocks = [];
//     let lastIdx = 0;
//     let match;

//     while ((match = fenceRegex.exec(raw)) !== null) {
//       if (match.index > lastIdx) {
//         blocks.push({
//           type: "prose",
//           text: raw.slice(lastIdx, match.index),
//         });
//       }
//       const hasClosingFence = match[0].endsWith("```");
//       blocks.push({
//         type: "code",
//         language: match[1] || "code",
//         code: match[2] || "",
//         partial: isStreaming && !hasClosingFence,
//       });
//       lastIdx = match.index + match[0].length;
//     }

//     if (lastIdx < raw.length) {
//       blocks.push({
//         type: "prose",
//         text: raw.slice(lastIdx),
//       });
//     }

//     return blocks;
//   }, [content, isStreaming]);

//   return (
//     <div className="space-y-2">
//       {segments.map((seg, idx) => {
//         if (seg.type === "code") {
//           return (
//             <div
//               key={idx}
//               className="rounded-lg overflow-hidden border border-zinc-800 bg-[#070b14]"
//             >
//               <div className="flex items-center justify-between px-2.5 py-1 bg-zinc-900/90 border-b border-zinc-800 text-[10px] font-mono text-zinc-400">
//                 <span>{seg.language}</span>
//                 {seg.partial && (
//                   <span className="text-sky-400">streaming block...</span>
//                 )}
//               </div>
//               <pre className="p-2.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-200/95">
//                 <code>{seg.code}</code>
//               </pre>
//             </div>
//           );
//         }

//         const lines = seg.text.split("\n");
//         return (
//           <div key={idx} className="space-y-1">
//             {lines.map((line, lineIdx) => {
//               if (!line.trim()) {
//                 return <div key={lineIdx} className="h-1.5" />;
//               }
//               if (line.startsWith("### ")) {
//                 return (
//                   <h4
//                     key={lineIdx}
//                     className="font-semibold text-zinc-100 text-xs pt-0.5"
//                   >
//                     {formatInlineText(line.slice(4))}
//                   </h4>
//                 );
//               }
//               if (line.startsWith("## ")) {
//                 return (
//                   <h3
//                     key={lineIdx}
//                     className="font-semibold text-zinc-100 text-[13px] pt-0.5"
//                   >
//                     {formatInlineText(line.slice(3))}
//                   </h3>
//                 );
//               }
//               if (/^\s*[-*]\s+/.test(line)) {
//                 return (
//                   <div key={lineIdx} className="flex items-start gap-1.5 pl-1">
//                     <span className="text-indigo-400 mt-0.5">•</span>
//                     <span className="flex-1">
//                       {formatInlineText(line.replace(/^\s*[-*]\s+/, ""))}
//                     </span>
//                   </div>
//                 );
//               }
//               return (
//                 <p key={lineIdx} className="leading-relaxed">
//                   {formatInlineText(line)}
//                 </p>
//               );
//             })}
//           </div>
//         );
//       })}
//       {isStreaming && (
//         <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-sky-400 animate-pulse" />
//       )}
//     </div>
//   );
// }

// const GENERATING_STATUSES = ["pending", "generating", "revising", "testing"];

// export default function IdeAgentSidebar({
//   project,
//   sendingChat,
//   stopping = false,
//   streamingMessage = null,
//   streamError = null,
//   isStreamConnected = false,
//   onSendChat,
//   onApproveBuild,
//   onStopGeneration,
//   onRetryStream,
// }) {
//   const [chatInput, setChatInput] = useState("");
//   const feedEndRef = useRef(null);

//   const isGenerating = Boolean(
//     project && GENERATING_STATUSES.includes(project.status)
//   );

//   const messages = project?.messages || [];
//   const lastMessage = messages[messages.length - 1];
//   const hasStreamingBubble = Boolean(
//     streamingMessage && typeof streamingMessage.content === "string"
//   );

//   const shouldShowStreamingBubble =
//     hasStreamingBubble &&
//     (isGenerating ||
//       !lastMessage ||
//       lastMessage.role !== "assistant" ||
//       lastMessage.content !== streamingMessage.content);

//   useEffect(() => {
//     feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages.length, streamingMessage?.content, isGenerating]);

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     if (!chatInput.trim() || sendingChat || isGenerating) return;
//     onSendChat(chatInput);
//     setChatInput("");
//   };

//   return (
//     <aside className="w-88 bg-zinc-900/70 border-l border-zinc-800 flex flex-col">
//       <div className="p-3 border-b border-zinc-800 flex items-center justify-between gap-2">
//         <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200 min-w-0">
//           {isGenerating ? (
//             <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0"/>
//           ) : (
//             <Sparkles className="w-4 h-4 text-indigo-400 shrink-0"/>
//           )}
//           <span className="truncate">Autonomous Engineer</span>
//           {isGenerating && (
//             <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-medium shrink-0">
//               {project.status}
//             </span>
//           )}
//         </div>
//         {project?.currentFile && (
//           <span className="text-[11px] font-mono text-indigo-400 truncate max-w-[140px]">
//             {project.currentFile}
//           </span>
//         )}
//       </div>

//       {/* Stream Connection / Error Banner */}
//       {(streamError || (isGenerating && !isStreamConnected)) && (
//         <div className="px-3 py-2 bg-amber-950/40 border-b border-amber-500/30 flex items-center justify-between gap-2 text-[11px] text-amber-200">
//           <div className="flex items-center gap-1.5 min-w-0">
//             <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0"/>
//             <span className="truncate">
//               {streamError || "Stream reconnecting — syncing state..."}
//             </span>
//           </div>
//           {onRetryStream && (
//             <button
//               type="button"
//               onClick={onRetryStream}
//               className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 shrink-0"
//             >
//               <RotateCcw className="w-3 h-3"/>
//               <span>Sync</span>
//             </button>
//           )}
//         </div>
//       )}

//       {/* Messages & Agent Activity Feed */}
//       <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
//         {messages.map((msg, idx) => (
//           <div
//             key={msg._id || idx}
//             className={`p-3 rounded-xl leading-relaxed ${
//               msg.role === "user"
//                 ? "bg-indigo-600 text-white ml-6"
//                 : "bg-zinc-950 border border-zinc-800 text-zinc-300 mr-4"
//             }`}
//           >
//             {msg.role === "user" ? (
//               <p className="whitespace-pre-wrap">{msg.content}</p>
//             ) : (
//               <FormattedMarkdownBlock content={msg.content} isStreaming="{false}"/>
//             )}
//             {msg.quickReplies?.length > 0 && !isGenerating && (
//               <div className="flex flex-wrap gap-1.5 mt-2.5">
//                 {msg.quickReplies.map((qr) => (
//                   <button
//                     key={qr}
//                     type="button"
//                     onClick={() =>
//                       qr.toLowerCase().includes("develop")
//                         ? onApproveBuild()
//                         : onSendChat(qr)
//                     }
//                     className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-indigo-600 text-[11px] text-zinc-200 hover:text-white transition"
//                   >
//                     {qr}
//                   </button>
//                 ))}
//               </div>
//             )}
//           </div>
//         ))}

//         {/* Live Token / Chunk Streaming Bubble */}
//         {shouldShowStreamingBubble && (
//           <div className="p-3 rounded-xl leading-relaxed bg-zinc-950 border border-sky-500/35 text-zinc-200 mr-4">
//             <div className="flex items-center justify-between text-[10px] text-sky-400 mb-1.5">
//               <span className="flex items-center gap-1.5 font-medium">
//                 <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
//                 Streaming response...
//               </span>
//               {project?.currentFile && (
//                 <span className="font-mono text-zinc-400 truncate max-w-[130px]">
//                   {project.currentFile}
//                 </span>
//               )}
//             </div>
//             <FormattedMarkdownBlock content="{streamingMessage.content}" isStreaming="{isGenerating}"/>
//           </div>
//         )}

//         {/* Active Generating Indicator when no streaming bubble text has arrived yet */}
//         {isGenerating && !shouldShowStreamingBubble && (
//           <div className="p-3 rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-300 mr-4 flex items-center gap-2.5">
//             <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0"/>
//             <div className="min-w-0">
//               <p className="font-medium text-zinc-200">
//                 {project?.status === "testing"
//                   ? "Verifying build in sandbox..."
//                   : project?.status === "revising"
//                   ? "Applying requested revisions..."
//                   : "Generating response & code..."}
//               </p>
//               {project?.currentFile && (
//                 <p className="text-[11px] font-mono text-zinc-400 truncate">
//                   {project.currentFile}
//                 </p>
//               )}
//             </div>
//           </div>
//         )}

//         {/* Failed or Cancelled Generation Notice */}
//         {(project?.status === "failed" || project?.status === "cancelled") && (
//           <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 space-y-1.5">
//             <div className="flex items-center gap-1.5 font-semibold text-rose-300">
//               <AlertTriangle className="w-4 h-4 shrink-0"/>
//               <span>
//                 {project.status === "cancelled"
//                   ? "Generation Stopped"
//                   : "Generation Interrupted"}
//               </span>
//             </div>
//             <p className="text-[11px] text-rose-200/90">
//               {project.error ||
//                 (project.status === "cancelled"
//                   ? "Generation was stopped."
//                   : "An error occurred during generation.")}
//             </p>
//           </div>
//         )}

//         {/* HITL Plan & Develop Approval Card */}
//         {project?.status === "awaiting_approval" &&
//           !project?.pendingToolApproval && (
//             <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/40 space-y-2.5">
//               <div className="flex items-center justify-between">
//                 <span className="font-semibold text-indigo-300">
//                   Architecture Blueprint Ready
//                 </span>
//                 <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
//                   {project.estimatedCredits || 50} credits
//                 </span>
//               </div>
//               <ul className="space-y-1 text-[11px] text-zinc-300">
//                 {(project.brief?.selectedFeatures || []).map((feat) => (
//                   <li key={feat} className="flex items-center gap-1.5">
//                     <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0"/>
//                     <span>{feat}</span>
//                   </li>
//                 ))}
//               </ul>
//               <button
//                 type="button"
//                 onClick={onApproveBuild}
//                 className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition"
//               >
//                 Approve &amp; Develop Full-Stack App
//               </button>
//             </div>
//           )}

//         {/* HITL Sensitive Command / Destructive Tool Approval Card */}
//         {project?.pendingToolApproval && (
//           <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-2">
//             <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
//               <AlertTriangle className="w-4 h-4"/>
//               <span>Action Approval Required</span>
//             </div>
//             <p className="text-[11px] text-zinc-300">
//               {project.pendingToolApproval.reason}
//             </p>
//           </div>
//         )}

//         <div ref={feedEndRef} />
//       </div>

//       {/* Chat Input Box + Stop Generation Button */}
//       <form
//         onSubmit={handleSubmit}
//         className="p-3 border-t border-zinc-800 flex items-center gap-2"
//       >
//         <input
//           type="text"
//           value={chatInput}
//           onChange={(e) => setChatInput(e.target.value)}
//           disabled={isGenerating}
//           placeholder={
//             isGenerating
//               ? "AI is generating... click Stop to cancel"
//               : project?.status === "clarifying"
//               ? "Reply to Nova or click a chip..."
//               : "Ask AI to modify frontend, API, or DB..."
//           }
//           className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 disabled:opacity-60 focus:outline-none focus:border-indigo-500"
//         />

//         {isGenerating && onStopGeneration ? (
//           <button
//             type="button"
//             onClick={onStopGeneration}
//             disabled={stopping}
//             title="Stop Generation"
//             className="px-2.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1 transition shrink-0"
//           >
//             {stopping ? (
//               <Loader2 className="w-3.5 h-3.5 animate-spin"/>
//             ) : (
//               <Square className="w-3.5 h-3.5 fill-current"/>
//             )}
//             <span>Stop</span>
//           </button>
//         ) : (
//           <button
//             type="submit"
//             disabled={sendingChat}
//             title="Send Message"
//             className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition shrink-0"
//           >
//             <Send className="w-3.5 h-3.5"/>
//           </button>
//         )}
//       </form>
//     </aside>
//   );
// }



import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  Square,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  WifiOff,
  RotateCcw,
} from "lucide-react";

// Format inline Markdown: **bold** and `code`
function formatInlineText(text = "") {
  const parts = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;

  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];

    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong
          key={`${match.index}-b`}
          className="font-semibold text-zinc-100"
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      parts.push(
        <code
          key={`${match.index}-c`}
          className="px-1 py-0.5 rounded bg-zinc-800/90 text-indigo-300 font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

// Render Markdown-like text and code blocks
function FormattedMarkdownBlock({
  content = "",
  isStreaming = false,
}) {
  const segments = useMemo(() => {
    const raw = String(content || "");

    const fenceRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)(?:```|$)/g;

    const blocks = [];
    let lastIdx = 0;
    let match;

    while ((match = fenceRegex.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        blocks.push({
          type: "prose",
          text: raw.slice(lastIdx, match.index),
        });
      }

      const hasClosingFence = match[0].endsWith("```");

      blocks.push({
        type: "code",
        language: match[1] || "code",
        code: match[2] || "",
        partial: isStreaming && !hasClosingFence,
      });

      lastIdx = match.index + match[0].length;
    }

    if (lastIdx < raw.length) {
      blocks.push({
        type: "prose",
        text: raw.slice(lastIdx),
      });
    }

    return blocks;
  }, [content, isStreaming]);

  return (
    <div className="space-y-2">
      {segments.map((seg, idx) => {
        if (seg.type === "code") {
          return (
            <div
              key={idx}
              className="rounded-lg overflow-hidden border border-zinc-800 bg-[#070b14]"
            >
              <div className="flex items-center justify-between px-2.5 py-1 bg-zinc-900/90 border-b border-zinc-800 text-[10px] font-mono text-zinc-400">
                <span>{seg.language}</span>

                {seg.partial && (
                  <span className="text-sky-400">
                    streaming block...
                  </span>
                )}
              </div>

              <pre className="p-2.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-200/95">
                <code>{seg.code}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.text.split("\n");

        return (
          <div key={idx} className="space-y-1">
            {lines.map((line, lineIdx) => {
              if (!line.trim()) {
                return <div key={lineIdx} className="h-1.5" />;
              }

              if (line.startsWith("### ")) {
                return (
                  <h4
                    key={lineIdx}
                    className="font-semibold text-zinc-100 text-xs pt-0.5"
                  >
                    {formatInlineText(line.slice(4))}
                  </h4>
                );
              }

              if (line.startsWith("## ")) {
                return (
                  <h3
                    key={lineIdx}
                    className="font-semibold text-zinc-100 text-[13px] pt-0.5"
                  >
                    {formatInlineText(line.slice(3))}
                  </h3>
                );
              }

              if (/^\s*[-*]\s+/.test(line)) {
                return (
                  <div
                    key={lineIdx}
                    className="flex items-start gap-1.5 pl-1"
                  >
                    <span className="text-indigo-400 mt-0.5">
                      •
                    </span>

                    <span className="flex-1">
                      {formatInlineText(
                        line.replace(/^\s*[-*]\s+/, "")
                      )}
                    </span>
                  </div>
                );
              }

              return (
                <p key={lineIdx} className="leading-relaxed">
                  {formatInlineText(line)}
                </p>
              );
            })}
          </div>
        );
      })}

      {isStreaming && (
        <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-sky-400 animate-pulse" />
      )}
    </div>
  );
}

const GENERATING_STATUSES = [
  "pending",
  "generating",
  "revising",
  "testing",
];

export default function IdeAgentSidebar({
  project,
  sendingChat,
  stopping = false,
  streamingMessage = null,
  streamError = null,
  isStreamConnected = false,
  onSendChat,
  onApproveBuild,
  onStopGeneration,
  onRetryStream,
}) {
  const [chatInput, setChatInput] = useState("");

  const feedEndRef = useRef(null);

  // Generation state
  const isGenerating = Boolean(
    project &&
      GENERATING_STATUSES.includes(project.status)
  );

  // Messages
  const messages = Array.isArray(project?.messages)
    ? project.messages
    : [];

  const lastMessage = messages[messages.length - 1];

  // Streaming state
  const hasStreamingBubble = Boolean(
    streamingMessage &&
      typeof streamingMessage.content === "string" &&
      streamingMessage.content.length > 0
  );

  const shouldShowStreamingBubble =
    hasStreamingBubble &&
    (
      isGenerating ||
      !lastMessage ||
      lastMessage.role !== "assistant" ||
      lastMessage.content !== streamingMessage.content
    );

  // Auto-scroll when messages or streaming content update
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [
    messages.length,
    lastMessage?.content,
    streamingMessage?.content,
    isGenerating,
  ]);

  // Handle chat submission
  const handleSubmit = (e) => {
    e.preventDefault();

    const message = chatInput.trim();

    if (
      !message ||
      sendingChat ||
      isGenerating ||
      typeof onSendChat !== "function"
    ) {
      return;
    }

    onSendChat(message);
    setChatInput("");
  };

  // Handle quick replies
  const handleQuickReply = (reply) => {
    if (!reply || isGenerating) return;

    if (reply.toLowerCase().includes("develop")) {
      onApproveBuild?.();
    } else {
      onSendChat?.(reply);
    }
  };

  return (
    <aside className="w-88 bg-zinc-900/70 border-l border-zinc-800 flex flex-col">

      {/* Header */}
      <div className="p-3 border-b border-zinc-800 flex items-center justify-between gap-2">

        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200 min-w-0">

          {isGenerating ? (
            <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
          )}

          <span className="truncate">
            Autonomous Engineer
          </span>

          {isGenerating && (
            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-medium shrink-0">
              {project.status}
            </span>
          )}
        </div>

        {project?.currentFile && (
          <span className="text-[11px] font-mono text-indigo-400 truncate max-w-[140px]">
            {project.currentFile}
          </span>
        )}

      </div>

      {/* Stream Connection / Error Banner */}
      {(streamError || (isGenerating && !isStreamConnected)) && (
        <div className="px-3 py-2 bg-amber-950/40 border-b border-amber-500/30 flex items-center justify-between gap-2 text-[11px] text-amber-200">

          <div className="flex items-center gap-1.5 min-w-0">
            <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />

            <span className="truncate">
              {streamError ||
                "Stream reconnecting — syncing state..."}
            </span>
          </div>

          {onRetryStream && (
            <button
              type="button"
              onClick={onRetryStream}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Sync</span>
            </button>
          )}

        </div>
      )}

      {/* Messages & Agent Activity Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">

        {messages.map((msg, idx) => (
          <div
            key={msg._id || idx}
            className={`p-3 rounded-xl leading-relaxed ${
              msg.role === "user"
                ? "bg-indigo-600 text-white ml-6"
                : "bg-zinc-950 border border-zinc-800 text-zinc-300 mr-4"
            }`}
          >

            {msg.role === "user" ? (
              <p className="whitespace-pre-wrap">
                {msg.content}
              </p>
            ) : (
              <FormattedMarkdownBlock
                content={msg.content}
                isStreaming={false}
              />
            )}

            {/* Quick Replies */}
            {msg.quickReplies?.length > 0 && !isGenerating && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">

                {msg.quickReplies.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => handleQuickReply(qr)}
                    className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-indigo-600 text-[11px] text-zinc-200 hover:text-white transition"
                  >
                    {qr}
                  </button>
                ))}

              </div>
            )}

          </div>
        ))}

        {/* Live Token / Chunk Streaming Bubble */}
        {shouldShowStreamingBubble && (
          <div className="p-3 rounded-xl leading-relaxed bg-zinc-950 border border-sky-500/35 text-zinc-200 mr-4">

            <div className="flex items-center justify-between text-[10px] text-sky-400 mb-1.5">

              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
                Streaming response...
              </span>

              {project?.currentFile && (
                <span className="font-mono text-zinc-400 truncate max-w-[130px]">
                  {project.currentFile}
                </span>
              )}

            </div>

            <FormattedMarkdownBlock
              content={streamingMessage.content}
              isStreaming={isGenerating}
            />

          </div>
        )}

        {/* Active Generating Indicator */}
        {isGenerating && !shouldShowStreamingBubble && (
          <div className="p-3 rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-300 mr-4 flex items-center gap-2.5">

            <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />

            <div className="min-w-0">

              <p className="font-medium text-zinc-200">
                {project?.status === "testing"
                  ? "Verifying build in sandbox..."
                  : project?.status === "revising"
                  ? "Applying requested revisions..."
                  : "Generating response & code..."}
              </p>

              {project?.currentFile && (
                <p className="text-[11px] font-mono text-zinc-400 truncate">
                  {project.currentFile}
                </p>
              )}

            </div>

          </div>
        )}

        {/* Failed or Cancelled Generation Notice */}
        {(project?.status === "failed" ||
          project?.status === "cancelled") && (
          <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 space-y-1.5">

            <div className="flex items-center gap-1.5 font-semibold text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />

              <span>
                {project.status === "cancelled"
                  ? "Generation Stopped"
                  : "Generation Interrupted"}
              </span>
            </div>

            <p className="text-[11px] text-rose-200/90">
              {project.error ||
                (project.status === "cancelled"
                  ? "Generation was stopped."
                  : "An error occurred during generation.")}
            </p>

          </div>
        )}

        {/* HITL Plan & Develop Approval Card */}
        {project?.status === "awaiting_approval" &&
          !project?.pendingToolApproval && (
            <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/40 space-y-2.5">

              <div className="flex items-center justify-between">

                <span className="font-semibold text-indigo-300">
                  Architecture Blueprint Ready
                </span>

                <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                  {project.estimatedCredits || 50} credits
                </span>

              </div>

              <ul className="space-y-1 text-[11px] text-zinc-300">

                {(project.brief?.selectedFeatures || []).map(
                  (feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  )
                )}

              </ul>

              <button
                type="button"
                onClick={onApproveBuild}
                disabled={!onApproveBuild}
                className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold transition"
              >
                Approve &amp; Develop Full-Stack App
              </button>

            </div>
          )}

        {/* HITL Sensitive Command / Destructive Tool Approval Card */}
        {project?.pendingToolApproval && (
          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-2">

            <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <AlertTriangle className="w-4 h-4" />
              <span>Action Approval Required</span>
            </div>

            <p className="text-[11px] text-zinc-300">
              {project.pendingToolApproval.reason}
            </p>

          </div>
        )}

        <div ref={feedEndRef} />

      </div>

      {/* Chat Input Box + Stop Generation Button */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-zinc-800 flex items-center gap-2"
      >

        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          disabled={isGenerating}
          placeholder={
            isGenerating
              ? "AI is generating... click Stop to cancel"
              : project?.status === "clarifying"
              ? "Reply to Nova or click a chip..."
              : "Ask AI to modify frontend, API, or DB..."
          }
          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 disabled:opacity-60 focus:outline-none focus:border-indigo-500"
        />

        {isGenerating && onStopGeneration ? (
          <button
            type="button"
            onClick={onStopGeneration}
            disabled={stopping}
            title="Stop Generation"
            className="px-2.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1 transition shrink-0"
          >
            {stopping ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Square className="w-3.5 h-3.5 fill-current" />
            )}

            <span>
              {stopping ? "Stopping..." : "Stop"}
            </span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={
              sendingChat ||
              !chatInput.trim() ||
              isGenerating
            }
            title="Send Message"
            className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition shrink-0"
          >
            {sendingChat ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
          </button>
        )}

      </form>

    </aside>
  );
}
