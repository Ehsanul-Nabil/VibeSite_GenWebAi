// import React, { useState } from "react";
// import { Sparkles, X, Loader2 } from "lucide-react";

// export default function InlineEditBar({
//   activeFile,
//   fullCode = "",
//   selectedCode = "",
//   onApplyInlineEdit,
//   onClose,
// }) {
//   const [instruction, setInstruction] = useState("");
//   const [applying, setApplying] = useState(false);

//   const snippet = (selectedCode || fullCode).trim();

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     if (!instruction.trim() || !snippet || applying || !onApplyInlineEdit) return;

//     setApplying(true);
//     try {
//       const ok = await onApplyInlineEdit(snippet, instruction.trim());
//       if (ok) {
//         setInstruction("");
//         onClose?.();
//       }
//     } finally {
//       setApplying(false);
//     }
//   };

//   return (
//     <form
//       onSubmit={handleSubmit}
//       className="flex items-center gap-2 px-3 py-2 bg-zinc-900 border-b border-zinc-800 text-xs"
//     >
//       <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
//       <span className="text-zinc-400 truncate max-w-[180px]" title={activeFile}>
//         {selectedCode ? "Selection" : "File"}: {activeFile}
//       </span>
//       <input
//         type="text"
//         value={instruction}
//         onChange={(e) => setInstruction(e.target.value)}
//         placeholder={
//           selectedCode
//             ? "Describe how to update selected code..."
//             : "Describe how to update this file..."
//         }
//         disabled={applying}
//         className="flex-1 bg-zinc-950 border border-zinc-700 rounded px-2.5 py-1.5 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
//         autoFocus
//       />
//       <button
//         type="submit"
//         disabled={applying || !instruction.trim() || !snippet}
//         className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium flex items-center gap-1.5"
//       >
//         {applying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
//         {applying ? "Applying..." : "Apply"}
//       </button>
//       {onClose && (
//         <button
//           type="button"
//           onClick={onClose}
//           className="p-1 text-zinc-400 hover:text-zinc-200"
//           title="Close"
//         >
//           <X className="w-4 h-4" />
//         </button>
//       )}
//     </form>
//   );
// }


import React, { useState } from "react";
import { Sparkles, X, Loader2, CornerDownLeft } from "lucide-react";

export default function InlineEditBar({
  activeFile,
  fullCode = "",
  selectedCode = "",
  onApplyInlineEdit,
  onClose,
}) {
  const [instruction, setInstruction] = useState("");
  const [applying, setApplying] = useState(false);

  const snippet = (selectedCode || fullCode).trim();
  const hasSelection = Boolean(selectedCode && selectedCode.trim());
  const canSubmit = Boolean(instruction.trim() && snippet && !applying);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit || !onApplyInlineEdit) return;

    setApplying(true);
    try {
      const ok = await onApplyInlineEdit(snippet, instruction.trim());
      if (ok) {
        setInstruction("");
        onClose?.();
      }
    } finally {
      setApplying(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape" && !applying) {
      e.preventDefault();
      onClose?.();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2.5 px-3.5 py-2 bg-gradient-to-r from-indigo-950/60 via-zinc-900/95 to-zinc-900/95 backdrop-blur-md border-b border-indigo-500/25 text-xs shadow-sm"
    >
      <div className="flex items-center justify-center w-6 h-6 rounded-md bg-indigo-500/15 border border-indigo-400/25 text-indigo-300 shrink-0">
        <Sparkles className="w-3.5 h-3.5" />
      </div>

      <div className="flex items-center gap-1.5 min-w-0 max-w-[220px] shrink-0">
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide uppercase ${
            hasSelection
              ? "bg-indigo-500/20 text-indigo-300 border border-indigo-400/25"
              : "bg-zinc-800 text-zinc-400 border border-zinc-700/70"
          }`}
        >
          {hasSelection ? "Selection" : "File"}
        </span>
        <span
          className="font-mono text-[11px] text-zinc-300 truncate"
          title={activeFile}
        >
          {activeFile}
        </span>
      </div>

      <div className="relative flex-1 flex items-center">
        <input
          type="text"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            hasSelection
              ? "Ask AI to refactor, fix, or update the selected code..."
              : "Ask AI to update this file..."
          }
          disabled={applying}
          autoFocus
          className="w-full bg-zinc-950/90 border border-zinc-800 hover:border-zinc-700 focus:border-indigo-500/80 focus:ring-2 focus:ring-indigo-500/20 rounded-lg pl-3 pr-14 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 transition-all focus:outline-none disabled:opacity-60"
        />
        <span className="pointer-events-none absolute right-2.5 text-[10px] font-mono text-zinc-500 hidden sm:inline">
          ESC
        </span>
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:border disabled:border-zinc-700/60 text-white font-medium flex items-center gap-1.5 transition-all shadow-xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
      >
        {applying ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Applying...</span>
          </>
        ) : (
          <>
            <span>Apply</span>
            <CornerDownLeft className="w-3 h-3 opacity-80" />
          </>
        )}
      </button>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          disabled={applying}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
          title="Dismiss (Esc)"
          aria-label="Close inline edit bar"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </form>
  );
}