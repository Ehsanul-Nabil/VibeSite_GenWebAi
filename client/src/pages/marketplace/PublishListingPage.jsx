import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, FolderGit2, ShieldAlert, CheckCircle2 } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";

export default function PublishListingPage() {
  const navigate = useNavigate();
  const { inspectLocalArchive, publishFromLocal, publishFromStudio } =
    useMarketplace();

  const [mode, setMode] = useState("local"); // "local" | "studio"
  const [title, setTitle] = useState("");
  const [shortSummary, setShortSummary] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("fullstack");
  const [pricingType, setPricingType] = useState("free");
  const [price, setPrice] = useState("0");
  const [tags, setTags] = useState("");
  const [studioProjectId, setStudioProjectId] = useState("");
  const [zipFile, setZipFile] = useState(null);

  const [inspection, setInspection] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [errMsg, setErrMsg] = useState(null);

  const handleInspect = async () => {
    if (!zipFile) {
      setErrMsg("Please select a .zip archive first.");
      return;
    }
    setSubmitting(true);
    setErrMsg(null);
    setMessage(null);
    try {
      const res = await inspectLocalArchive(zipFile);
      setInspection(res);
      const ai = res?.aiMetadata || res?.draftMetadata || res?.metadata;
      if (ai) {
        if (!title && ai.title) setTitle(ai.title);
        if (!shortSummary && ai.shortSummary) setShortSummary(ai.shortSummary);
        if (!description && ai.description) setDescription(ai.description);
        if (!tags && Array.isArray(ai.tags)) setTags(ai.tags.join(", "));
      }
      setMessage("Archive inspected successfully.");
    } catch (err) {
      setErrMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrMsg(null);
    setMessage(null);

    const parsedTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      if (mode === "local") {
        if (!zipFile) {
          throw new Error("Please attach a .zip project bundle.");
        }
        const fd = new FormData();
        fd.append("bundle", zipFile);
        if (title) fd.append("title", title);
        if (shortSummary) fd.append("shortSummary", shortSummary);
        if (description) fd.append("description", description);
        fd.append("category", category);
        fd.append("pricingType", pricingType);
        fd.append("price", pricingType === "free" ? "0" : String(price || 0));
        fd.append("tags", JSON.stringify(parsedTags));

        await publishFromLocal(fd);
      } else {
        if (!studioProjectId.trim()) {
          throw new Error("Please enter a VibeSite Studio Project ID.");
        }
        await publishFromStudio({
          studioProjectId: studioProjectId.trim(),
          title: title || undefined,
          shortSummary: shortSummary || undefined,
          description: description || undefined,
          category,
          pricingType,
          price: pricingType === "free" ? 0 : Number(price || 0),
          tags: parsedTags,
        });
      }

      setMessage("Listing submitted! Redirecting to Seller Dashboard...");
      setTimeout(() => navigate("/marketplace/seller"), 900);
    } catch (err) {
      setErrMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <button
          onClick={() => navigate("/marketplace")}
          className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </button>

        <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Publish a Marketplace Project</h1>
            <p className="text-sm text-white/60 mt-1">
              Upload a safe `.zip` archive or export directly from VibeSite Studio.
            </p>
          </div>

          {/* Source Switcher */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setMode("local")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                mode === "local"
                  ? "bg-indigo-600 text-white"
                  : "bg-white/10 text-white/70"
              }`}
            >
              <Upload className="w-4 h-4" /> Local .ZIP Bundle
            </button>
            <button
              type="button"
              onClick={() => setMode("studio")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                mode === "studio"
                  ? "bg-indigo-600 text-white"
                  : "bg-white/10 text-white/70"
              }`}
            >
              <FolderGit2 className="w-4 h-4" /> From VibeSite Studio
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "local" ? (
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
                <label className="block text-sm font-medium">
                  Project Archive (.zip)
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="file"
                    accept=".zip,application/zip"
                    onChange={(e) => setZipFile(e.target.files?.[0] || null)}
                    className="flex-1 text-sm text-white/80 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-white/10 file:text-white hover:file:bg-white/20"
                  />
                  <button
                    type="button"
                    disabled={submitting || !zipFile}
                    onClick={handleInspect}
                    className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-50 text-sm font-medium cursor-pointer"
                  >
                    Inspect & AI Draft
                  </button>
                </div>

                {inspection && (
                  <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 text-xs space-y-1 text-white/75">
                    <div>
                      Detected Framework:{" "}
                      <strong className="text-indigo-300">
                        {inspection.detectedFramework || inspection.framework || "Unknown"}
                      </strong>
                    </div>
                    {(inspection.warnings || inspection.findings || []).length > 0 && (
                      <div className="text-amber-300 flex items-center gap-1.5 pt-1">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>
                          {(inspection.warnings || inspection.findings).join(" • ")}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium mb-1">
                  VibeSite Studio Project ID
                </label>
                <input
                  type="text"
                  value={studioProjectId}
                  onChange={(e) => setStudioProjectId(e.target.value)}
                  placeholder="Enter your project ID"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., SaaS Starter Kit with Auth & Billing"
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Short Summary
              </label>
              <input
                type="text"
                value={shortSummary}
                onChange={(e) => setShortSummary(e.target.value)}
                placeholder="One-line pitch for catalog cards"
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe setup instructions, included modules, and architecture..."
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
                >
                  <option value="fullstack" className="bg-[#0b0b0f]">Full-Stack</option>
                  <option value="frontend" className="bg-[#0b0b0f]">Frontend</option>
                  <option value="backend" className="bg-[#0b0b0f]">Backend / API</option>
                  <option value="landing" className="bg-[#0b0b0f]">Landing Page</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Pricing</label>
                <select
                  value={pricingType}
                  onChange={(e) => setPricingType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
                >
                  <option value="free" className="bg-[#0b0b0f]">Free</option>
                  <option value="paid" className="bg-[#0b0b0f]">Paid</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Price (USD)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={pricingType === "free"}
                  value={pricingType === "free" ? 0 : price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm disabled:opacity-40"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="react, vite, express, mongodb, tailwind"
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            {errMsg && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                {errMsg}
              </div>
            )}

            {message && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
            >
              {submitting ? "Publishing..." : "Publish Listing"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}