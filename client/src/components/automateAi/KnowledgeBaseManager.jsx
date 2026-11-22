import React, { useRef, useState } from "react";
import { FileText, Loader2, Paperclip, Trash2, UploadCloud } from "lucide-react";
import { useAgent } from "../../context/AgentContext";

function KnowledgeBaseManager({
  agentId = "global",
  docs = [],
  onDocsChange,
  compact = false,
}) {
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const { uploadKnowledgeDoc, deleteKnowledgeDoc } = useAgent();

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);
    try {
      const res = await uploadKnowledgeDoc(file, agentId);
      const createdDoc = res?.document || {
        docId: res?.docId,
        fileName: res?.fileName || file.name,
        chunkCount: res?.chunkCount || 1,
      };
      onDocsChange?.((prev) => [createdDoc, ...prev]);
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message ||
          "Upload failed. Supported formats: PDF, TXT, MD, CSV."
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (docId) => {
    if (!docId || deletingId) return;
    setError("");
    setDeletingId(docId);
    try {
      await deleteKnowledgeDoc(docId);
      onDocsChange?.((prev) => prev.filter((d) => d.docId !== docId));
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to delete document.");
    } finally {
      setDeletingId(null);
    }
  };

  if (compact) {
    return (
      <div className="space-y-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.csv,text/plain,text/csv,application/pdf"
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-[11px] font-medium text-white/75 transition hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-white disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 size={12} className="animate-spin text-indigo-400" />
            ) : (
              <Paperclip size={12} className="text-cyan-400" />
            )}
            <span>{uploading ? "Indexing..." : "Add Knowledge Doc"}</span>
          </button>

          {docs.map((doc) => (
            <span
              key={doc.docId}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] text-indigo-200"
            >
              <FileText size={11} className="shrink-0 text-cyan-400" />
              <span className="max-w-36 truncate">{doc.fileName}</span>
              <button
                type="button"
                disabled={deletingId === doc.docId}
                onClick={() => handleDelete(doc.docId)}
                aria-label={`Delete ${doc.fileName}`}
                className="ml-0.5 cursor-pointer text-white/45 transition hover:text-red-400 disabled:opacity-50"
              >
                {deletingId === doc.docId ? (
                  <Loader2 size={11} className="animate-spin" />
                ) : (
                  <Trash2 size={11} />
                )}
              </button>
            </span>
          ))}
        </div>

        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-white/85">
            Knowledge Base Documents (RAG)
          </p>
          <p className="text-[11px] text-white/45">
            Upload PDF, TXT, MD, or CSV files for private vector retrieval.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.csv,text/plain,text/csv,application/pdf"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <UploadCloud size={14} />
            )}
            <span>{uploading ? "Indexing..." : "Upload File"}</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      {docs.length > 0 && (
        <div className="space-y-2 pt-1">
          {docs.map((doc) => (
            <div
              key={doc.docId}
              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText size={14} className="shrink-0 text-cyan-400" />
                <span className="truncate font-medium text-white/90">
                  {doc.fileName}
                </span>
                {doc.chunkCount && (
                  <span className="shrink-0 rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] text-white/50">
                    {doc.chunkCount} chunks
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={deletingId === doc.docId}
                onClick={() => handleDelete(doc.docId)}
                aria-label={`Remove ${doc.fileName}`}
                className="ml-2 cursor-pointer rounded-lg p-1.5 text-white/45 transition hover:bg-red-500/15 hover:text-red-400 disabled:opacity-50"
              >
                {deletingId === doc.docId ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default KnowledgeBaseManager;