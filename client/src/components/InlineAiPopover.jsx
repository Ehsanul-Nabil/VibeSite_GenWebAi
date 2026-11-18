// import React, { useEffect, useMemo, useRef, useState } from "react";
// import {
//   SparklesIcon,
//   ArrowRightIcon,
//   Loader2Icon,
//   XIcon,
//   Wand2Icon,
// } from "lucide-react";
// import { getContextualSuggestions } from "../utils/inlineSuggestions";
// import { useAppContext } from "../context/AppContext";

// const InlineAiPopover = ({ selection, onClose, onApplyEdit }) => {
//   const [prompt, setPrompt] = useState("");
//   const [errorMsg, setErrorMsg] = useState("");
//   const inputRef = useRef(null);

//   const { isInlineEditing } = useAppContext();

//   const suggestions = useMemo(
//     () => getContextualSuggestions(selection?.text || ""),
//     [selection?.text]
//   );

//   useEffect(() => {
//     if (selection) {
//       setPrompt("");
//       setErrorMsg("");
//       setTimeout(() => inputRef.current?.focus(), 50);
//     }
//   }, [selection]);

//   useEffect(() => {
//     if (!selection) return;
//     const handleKeyDown = (e) => {
//       if (e.key === "Escape" && !isInlineEditing) {
//         onClose();
//       }
//     };
//     window.addEventListener("keydown", handleKeyDown);
//     return () => window.removeEventListener("keydown", handleKeyDown);
//   }, [selection, isInlineEditing, onClose]);

//   if (!selection) return null;

//   const handleSubmit = async (instructionText) => {
//     const finalInstruction = (instructionText || prompt).trim();
//     if (!finalInstruction || isInlineEditing) return;

//     setErrorMsg("");

//     try {
//       await onApplyEdit({
//         filePath: selection.filePath,
//         selectedCode: selection.text,
//         instruction: finalInstruction,
//       });
//       onClose();
//     } catch (err) {
//       setErrorMsg(err?.message || "Failed to apply AI edit.");
//     }
//   };

//   return (
//     <div
//       style={{
//         top: `${Math.min(selection.top + 12, window.innerHeight - 250)}px`,
//         left: `${Math.max(16, Math.min(selection.left, window.innerWidth - 440))}px`,
//       }}
//       className="fixed z-50 w-[410px] rounded-xl border border-indigo-500/40 bg-[#0f131f]/95 p-3 text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl"
//       onMouseDown={(e) => e.stopPropagation()}
//     >
//       {/* Header */}
//       <div className="flex items-center justify-between mb-2">
//         <div className="flex items-center gap-1.5 text-[11px] font-medium text-indigo-300">
//           <SparklesIcon size={13} className="text-indigo-400" />
//           <span>AI Inline Edit</span>
//           <span className="text-slate-500 font-mono">
//             ({selection.filePath.split("/").pop()})
//           </span>
//         </div>
//         <button
//           onClick={onClose}
//           disabled={isInlineEditing}
//           className="text-slate-500 hover:text-slate-300 p-0.5 cursor-pointer disabled:opacity-40"
//           aria-label="Close inline AI editor"
//         >
//           <XIcon size={13} />
//         </button>
//       </div>

//       {/* Prompt Input */}
//       <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1.5 focus-within:border-indigo-500">
//         <Wand2Icon size={14} className="text-indigo-400 shrink-0" />
//         <input
//           ref={inputRef}
//           type="text"
//           value={prompt}
//           disabled={isInlineEditing}
//           onChange={(e) => setPrompt(e.target.value)}
//           onKeyDown={(e) => {
//             if (e.key === "Enter") handleSubmit();
//           }}
//           placeholder="Describe how to change this code..."
//           className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
//         />
//         <button
//           onClick={() => handleSubmit()}
//           disabled={isInlineEditing || !prompt.trim()}
//           className="rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 p-1.5 text-white cursor-pointer transition-colors"
//         >
//           {isInlineEditing ? (
//             <Loader2Icon size={12} className="animate-spin" />
//           ) : (
//             <ArrowRightIcon size={12} />
//           )}
//         </button>
//       </div>

//       {errorMsg && (
//         <p className="mt-1.5 text-[11px] text-rose-400">{errorMsg}</p>
//       )}

//       {/* Automatic Smart Suggestions */}
//       <div className="mt-2.5">
//         <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">
//           Suggested Actions
//         </div>
//         <div className="flex flex-wrap gap-1.5">
//           {suggestions.map((item) => (
//             <button
//               key={item.label}
//               disabled={isInlineEditing}
//               onClick={() => handleSubmit(item.prompt)}
//               className="rounded-md border border-slate-700/70 bg-slate-800/70 hover:bg-indigo-600/25 hover:border-indigo-500/50 px-2 py-1 text-[11px] text-slate-300 hover:text-indigo-200 transition-all cursor-pointer disabled:opacity-50"
//             >
//               {item.label}
//             </button>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default InlineAiPopover;


import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SparklesIcon,
  ArrowRightIcon,
  Loader2Icon,
  XIcon,
  Wand2Icon,
} from "lucide-react";
import { getContextualSuggestions } from "../utils/inlineSuggestions";
import { useAppContext } from "../context/AppContext";

const InlineAiPopover = ({ selection, onClose, onApplyEdit }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const inputRef = useRef(null);

  const { isInlineEditing } = useAppContext();

  const suggestions = useMemo(
    () => getContextualSuggestions(selection?.text || ""),
    [selection?.text]
  );

  // Reset to compact trigger pill whenever a new selection is made
  useEffect(() => {
    if (selection) {
      setIsExpanded(Boolean(selection.autoExpand));
      setPrompt("");
      setErrorMsg("");
    }
  }, [selection]);

  // Focus input ONLY after user explicitly expands the AI editor
  useEffect(() => {
    if (isExpanded) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isExpanded]);

  // Keyboard shortcuts: Ctrl/Cmd + K expands the pill; Escape closes
  useEffect(() => {
    if (!selection) return;

    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsExpanded(true);
      } else if (e.key === "Escape" && !isInlineEditing) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selection, isInlineEditing, onClose]);

  if (!selection) return null;

  // Stage 1: Non-intrusive floating trigger pill (does NOT steal editor focus, so Ctrl+C works!)
  if (!isExpanded) {
    return (
      <div
        style={{
          top: `${Math.min(selection.top + 8, window.innerHeight - 50)}px`,
          left: `${Math.max(16, Math.min(selection.left, window.innerWidth - 200))}px`,
        }}
        className="fixed z-50 flex items-center gap-1 rounded-lg border border-indigo-500/50 bg-[#0f131f]/95 p-1 text-slate-100 shadow-xl backdrop-blur-md"
        onMouseDown={(e) => {
          // Prevent stealing focus or collapsing CodeMirror selection
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600/90 hover:bg-indigo-500 px-2.5 py-1 text-[11px] font-medium text-white transition-colors cursor-pointer"
        >
          <SparklesIcon size={12} />
          <span>Edit with AI</span>
          <kbd className="ml-1 rounded bg-indigo-950/80 px-1 py-0.5 text-[9px] text-indigo-200 font-mono">
            Ctrl+K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
          aria-label="Dismiss AI trigger"
        >
          <XIcon size={12} />
        </button>
      </div>
    );
  }

  // Stage 2: Expanded AI Inline Editor
  const handleSubmit = async (instructionText) => {
    const finalInstruction = (instructionText || prompt).trim();
    if (!finalInstruction || isInlineEditing) return;

    setErrorMsg("");

    try {
      await onApplyEdit({
        filePath: selection.filePath,
        selectedCode: selection.text,
        instruction: finalInstruction,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to apply AI edit.");
    }
  };

  return (
    <div
      style={{
        top: `${Math.min(selection.top + 12, window.innerHeight - 250)}px`,
        left: `${Math.max(16, Math.min(selection.left, window.innerWidth - 440))}px`,
      }}
      className="fixed z-50 w-[410px] rounded-xl border border-indigo-500/40 bg-[#0f131f]/95 p-3 text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl"
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-indigo-300">
          <SparklesIcon size={13} className="text-indigo-400" />
          <span>AI Inline Edit</span>
          <span className="text-slate-500 font-mono">
            ({selection.filePath.split("/").pop()})
          </span>
        </div>
        <button
          onClick={onClose}
          disabled={isInlineEditing}
          className="text-slate-500 hover:text-slate-300 p-0.5 cursor-pointer disabled:opacity-40"
          aria-label="Close inline AI editor"
        >
          <XIcon size={13} />
        </button>
      </div>

      {/* Prompt Input */}
      <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1.5 focus-within:border-indigo-500">
        <Wand2Icon size={14} className="text-indigo-400 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={prompt}
          disabled={isInlineEditing}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSubmit();
          }}
          placeholder="Describe how to change this code..."
          className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
        />
        <button
          onClick={() => handleSubmit()}
          disabled={isInlineEditing || !prompt.trim()}
          className="rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 p-1.5 text-white cursor-pointer transition-colors"
        >
          {isInlineEditing ? (
            <Loader2Icon size={12} className="animate-spin" />
          ) : (
            <ArrowRightIcon size={12} />
          )}
        </button>
      </div>

      {errorMsg && (
        <p className="mt-1.5 text-[11px] text-rose-400">{errorMsg}</p>
      )}

      {/* Automatic Smart Suggestions */}
      <div className="mt-2.5">
        <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">
          Suggested Actions
        </div>
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((item) => (
            <button
              key={item.label}
              disabled={isInlineEditing}
              onClick={() => handleSubmit(item.prompt)}
              className="rounded-md border border-slate-700/70 bg-slate-800/70 hover:bg-indigo-600/25 hover:border-indigo-500/50 px-2 py-1 text-[11px] text-slate-300 hover:text-indigo-200 transition-all cursor-pointer disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default InlineAiPopover;