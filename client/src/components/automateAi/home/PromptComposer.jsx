// import React, { useRef } from "react";
// import { ArrowUpIcon, ImagePlus, RotateCcw, X } from "lucide-react";
// import { darkPanel, whiteBtn } from "./constants";

// function PromptComposer({
//   message,
//   setMessage,
//   selectedAgentObj,
//   imagePreview,
//   selectedImage,
//   aiLoading,
//   approvalLoading,
//   imageUploading,
//   pendingApproval,
//   onImageChange,
//   onClearImage,
//   onNewChat,
//   onSubmit,
// }) {
//   const fileInputRef = useRef(null);

//   const handleClear = () => {
//     onClearImage();
//     if (fileInputRef.current) {
//       fileInputRef.current.value = "";
//     }
//   };

//   const disabled = aiLoading || approvalLoading || imageUploading;

//   return (
//     <div className="z-20 w-full shrink-0 pb-4 pt-2 sm:pb-6">
//       <form
//         onSubmit={onSubmit}
//         className={`mx-auto w-full rounded-2xl p-3 transition focus-within:border-indigo-500/40 ${darkPanel}`}
//       >
//         {imagePreview && (
//           <div className="relative mb-3 inline-block">
//             <img
//               src={imagePreview}
//               alt="Selected preview"
//               className="max-h-28 rounded-xl border border-white/10 object-cover"
//             />
//             <button
//               type="button"
//               onClick={handleClear}
//               aria-label="Remove selected image"
//               className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-[#0b0b0f] text-zinc-200 ring-1 ring-white/15 hover:bg-zinc-800"
//             >
//               <X size={13} />
//             </button>
//           </div>
//         )}

//         <textarea
//           rows={2}
//           value={message}
//           onChange={(e) => setMessage(e.target.value)}
//           onKeyDown={(e) => {
//             if (e.key === "Enter" && !e.shiftKey) {
//               e.preventDefault();
//               onSubmit(e);
//             }
//           }}
//           placeholder={
//             selectedAgentObj
//               ? `Message ${selectedAgentObj.name}...`
//               : "Ask Automate AI anything..."
//           }
//           className="w-full resize-none bg-transparent px-1 text-sm text-white placeholder-white/40 focus:outline-none"
//         />

//         <div className="mt-2 flex items-center justify-between border-t border-white/[0.06] pt-2">
//           <div>
//             <input
//               ref={fileInputRef}
//               type="file"
//               accept="image/*"
//               onChange={onImageChange}
//               className="hidden"
//             />
//             <button
//               type="button"
//               disabled={disabled}
//               onClick={() => fileInputRef.current?.click()}
//               aria-label="Attach image"
//               className="grid size-8 place-items-center rounded-lg text-white/50 transition hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
//             >
//               <ImagePlus size={16} />
//             </button>
//           </div>

//           <div className="flex items-center gap-2">
//             <button
//               type="button"
//               disabled={disabled}
//               onClick={() => {
//                 onNewChat();
//                 if (fileInputRef.current) fileInputRef.current.value = "";
//               }}
//               className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs text-white/70 transition hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
//             >
//               <RotateCcw size={12} />
//               <span>New Chat</span>
//             </button>
//             <button
//               disabled={
//                 disabled ||
//                 Boolean(pendingApproval) ||
//                 (!message.trim() && !selectedImage)
//               }
//               type="submit"
//               aria-label="Send message"
//               className={`grid size-8 shrink-0 place-items-center ${whiteBtn} disabled:bg-white/10 disabled:text-white/30`}
//             >
//               <ArrowUpIcon size={16} />
//             </button>
//           </div>
//         </div>
//       </form>
//     </div>
//   );
// }

// export default PromptComposer;



import React, { useRef } from "react";
import { ArrowUpIcon, ImagePlus, RotateCcw, X } from "lucide-react";
import { darkPanel, whiteBtn } from "./constants";
import KnowledgeBaseManager from "../KnowledgeBaseManager";

function PromptComposer({
  message,
  setMessage,
  selectedAgent,
  selectedAgentObj,
  knowledgeDocs,
  setKnowledgeDocs,
  imagePreview,
  selectedImage,
  aiLoading,
  approvalLoading,
  imageUploading,
  pendingApproval,
  onImageChange,
  onClearImage,
  onNewChat,
  onSubmit,
}) {
  const fileInputRef = useRef(null);

  const handleClear = () => {
    onClearImage();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const disabled = aiLoading || approvalLoading || imageUploading;

  return (
    <div className="z-20 w-full shrink-0 pb-4 pt-2 sm:pb-6">
      <form
        onSubmit={onSubmit}
        className={`mx-auto w-full rounded-2xl p-3 transition focus-within:border-indigo-500/40 ${darkPanel}`}
      >
        <div className="mb-2 border-b border-white/[0.06] pb-2">
          <KnowledgeBaseManager
            agentId={selectedAgent || "global"}
            docs={knowledgeDocs}
            onDocsChange={setKnowledgeDocs}
            compact
          />
        </div>

        {imagePreview && (
          <div className="relative mb-3 inline-block">
            <img
              src={imagePreview}
              alt="Selected preview"
              className="max-h-28 rounded-xl border border-white/10 object-cover"
            />
            <button
              type="button"
              onClick={handleClear}
              aria-label="Remove selected image"
              className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-[#0b0b0f] text-zinc-200 ring-1 ring-white/15 hover:bg-zinc-800"
            >
              <X size={13} />
            </button>
          </div>
        )}

        <textarea
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSubmit(e);
            }
          }}
          placeholder={
            selectedAgentObj
              ? `Message ${selectedAgentObj.name}...`
              : "Ask Automate AI anything..."
          }
          className="w-full resize-none bg-transparent px-1 text-sm text-white placeholder-white/40 focus:outline-none"
        />

        <div className="mt-2 flex items-center justify-between border-t border-white/[0.06] pt-2">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onImageChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach image"
              className="grid size-8 place-items-center rounded-lg text-white/50 transition hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
            >
              <ImagePlus size={16} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                onNewChat();
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs text-white/70 transition hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
            >
              <RotateCcw size={12} />
              <span>New Chat</span>
            </button>
            <button
              disabled={
                disabled ||
                Boolean(pendingApproval) ||
                (!message.trim() && !selectedImage)
              }
              type="submit"
              aria-label="Send message"
              className={`grid size-8 shrink-0 place-items-center ${whiteBtn} disabled:bg-white/10 disabled:text-white/30`}
            >
              <ArrowUpIcon size={16} />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default PromptComposer;