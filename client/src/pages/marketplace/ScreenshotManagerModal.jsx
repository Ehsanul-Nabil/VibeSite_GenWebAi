import React, { useEffect, useState } from "react";
import {
  X,
  ImagePlus,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
} from "lucide-react";

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
const MAX_SCREENSHOTS = 15;

async function uploadScreenshotToCloudinary(file) {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(
      "Missing VITE_CLOUDINARY_CLOUD_NAME or VITE_CLOUDINARY_UPLOAD_PRESET"
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", "vibesite/marketplace-screenshots");

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      CLOUDINARY_CLOUD_NAME
    )}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await res.json();
  if (!res.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || "Cloudinary upload failed.");
  }

  return data.secure_url;
}

function normalizeListingScreenshots(raw) {
  if (!Array.isArray(raw)) return [];
  return [...raw]
    .sort((a, b) => {
      const orderA = Number.isFinite(Number(a?.order))
        ? Number(a.order)
        : Number.MAX_SAFE_INTEGER;
      const orderB = Number.isFinite(Number(b?.order))
        ? Number(b.order)
        : Number.MAX_SAFE_INTEGER;
      return orderA - orderB;
    })
    .map((shot, idx) => ({
      url:
        typeof shot === "string" ? shot.trim() : String(shot?.url || "").trim(),
      caption:
        typeof shot === "object" && shot?.caption
          ? String(shot.caption).slice(0, 160)
          : "",
      order: idx,
    }))
    .filter((shot) => Boolean(shot.url));
}

export default function ScreenshotManagerModal({ listing, onClose, onSave }) {
  const [shots, setShots] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    setShots(normalizeListingScreenshots(listing?.screenshots));
    setErrMsg("");
    setSavedMsg("");
  }, [listing]);

  if (!listing) return null;

  const handleFilesSelected = async (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (!selected.length) return;

    const slotsLeft = MAX_SCREENSHOTS - shots.length;
    if (slotsLeft <= 0) {
      setErrMsg(`Maximum ${MAX_SCREENSHOTS} screenshots allowed per listing.`);
      return;
    }

    const batch = selected.slice(0, slotsLeft);
    setUploading(true);
    setErrMsg("");
    setSavedMsg("");
    setUploadStatus(`Uploading 0/${batch.length}...`);

    try {
      const uploadedItems = [];
      for (let i = 0; i < batch.length; i += 1) {
        const url = await uploadScreenshotToCloudinary(batch[i]);
        uploadedItems.push({
          url,
          caption: "",
          order: shots.length + uploadedItems.length,
        });
        setUploadStatus(`Uploading ${i + 1}/${batch.length}...`);
      }

      setShots((prev) => {
        const seen = new Set(prev.map((s) => s.url));
        const next = [...prev];
        for (const item of uploadedItems) {
          if (!seen.has(item.url) && next.length < MAX_SCREENSHOTS) {
            seen.add(item.url);
            next.push(item);
          }
        }
        return next.map((s, idx) => ({ ...s, order: idx }));
      });
    } catch (err) {
      setErrMsg(err?.message || "Failed to upload screenshots.");
    } finally {
      setUploading(false);
      setUploadStatus("");
    }
  };

  const handleCaptionEdit = (index, value) => {
    setSavedMsg("");
    setShots((prev) =>
      prev.map((s, idx) =>
        idx === index ? { ...s, caption: value.slice(0, 160) } : s
      )
    );
  };

  const handleMove = (index, delta) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= shots.length) return;
    setSavedMsg("");
    setShots((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy.map((s, idx) => ({ ...s, order: idx }));
    });
  };

  const handleDelete = (index) => {
    setSavedMsg("");
    setShots((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((s, idx) => ({ ...s, order: idx }))
    );
  };

  const handleSaveClick = async () => {
    if (uploading || saving) return;
    setSaving(true);
    setErrMsg("");
    setSavedMsg("");

    const payload = shots.map((s, idx) => ({
      url: s.url,
      caption: (s.caption || "").trim(),
      order: idx,
    }));

    try {
      await onSave(listing._id, payload);
      setSavedMsg("Website screenshots saved.");
    } catch (err) {
      setErrMsg(
        err?.error?.message ||
          err?.message ||
          "Could not save screenshot changes."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#0b0b12] border border-white/15 p-6 text-white space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-bold">Manage Website Screenshots</h2>
            <p className="text-xs text-white/60 mt-0.5">{listing.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-white/85">
              <ImagePlus className="w-4 h-4 text-indigo-400" />
              <span>
                Upload Screenshots ({shots.length}/{MAX_SCREENSHOTS})
              </span>
            </label>
            {uploading && (
              <span className="text-xs text-indigo-300">{uploadStatus}</span>
            )}
          </div>

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            multiple
            disabled={uploading || saving || shots.length >= MAX_SCREENSHOTS}
            onChange={handleFilesSelected}
            className="block w-full text-xs text-white/80 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-white/10 file:text-white hover:file:bg-white/20 file:cursor-pointer bg-white/[0.03] border border-white/10 rounded-xl p-2 disabled:opacity-50"
          />
        </div>

        {errMsg && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
            {errMsg}
          </div>
        )}

        {savedMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        {shots.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-white/15 text-center text-sm text-white/50">
            No screenshots attached yet. Select image files above to add website
            screenshots.
          </div>
        ) : (
          <div className="space-y-3">
            {shots.map((shot, idx) => (
              <div
                key={`${shot.url}-${idx}`}
                className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center gap-3.5"
              >
                <img
                  src={shot.url}
                  alt={shot.caption || `Screenshot ${idx + 1}`}
                  className="w-full sm:w-36 h-20 rounded-lg object-cover bg-black border border-white/10 shrink-0"
                />

                <div className="flex-1 w-full space-y-1.5">
                  <div className="text-[11px] text-white/45">
                    Position #{idx + 1}
                  </div>
                  <input
                    type="text"
                    maxLength={160}
                    value={shot.caption}
                    onChange={(e) => handleCaptionEdit(idx, e.target.value)}
                    placeholder="Optional caption (e.g., Home Page, Admin Panel)"
                    className="w-full px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex sm:flex-col items-center gap-1.5 self-end sm:self-center">
                  <button
                    type="button"
                    disabled={idx === 0 || uploading || saving}
                    onClick={() => handleMove(idx, -1)}
                    title="Move up"
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === shots.length - 1 || uploading || saving}
                    onClick={() => handleMove(idx, 1)}
                    title="Move down"
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={uploading || saving}
                    onClick={() => handleDelete(idx)}
                    title="Delete screenshot"
                    className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 disabled:opacity-35 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={handleSaveClick}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold cursor-pointer"
          >
            {saving ? "Saving..." : "Save Screenshots"}
          </button>
        </div>
      </div>
    </div>
  );
}