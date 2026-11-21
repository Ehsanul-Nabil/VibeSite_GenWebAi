import React, { useEffect, useState } from "react";
import { XIcon, RocketIcon, Loader2Icon, DollarSignIcon } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/api";
import { useAppContext } from "../../context/AppContext";

const CATEGORIES = [
  "SAAS & AI TOOLS",
  "E-COMMERCE & RETAIL",
  "PRODUCTIVITY & COLLABORATION",
  "BUSINESS & OPERATIONS",
  "MEDIA & CONTENT",
  "PORTFOLIO & PERSONAL",
];

const PublishModal = ({ isOpen, onClose, initialProject = null }) => {
  const { projects = [], loadProjects, publishToMarketplace } = useAppContext();

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("SAAS & AI TOOLS");
  const [techTagsInput, setTechTagsInput] = useState(
    "Vibe Studio, React, Tailwind CSS"
  );
  const [isFree, setIsFree] = useState(true);
  const [price, setPrice] = useState(19);
  const [originalPrice, setOriginalPrice] = useState(49);
  const [loadingList, setLoadingList] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Always fetch fresh projects list when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoadingList(true);
    Promise.resolve(loadProjects?.()).finally(() => {
      if (active) setLoadingList(false);
    });
    return () => {
      active = false;
    };
  }, [isOpen, loadProjects]);

  // Auto-select initialProject or the first project once projects load
  useEffect(() => {
    if (!isOpen) return;

    if (initialProject) {
      setSelectedProjectId(initialProject._id);
      setTitle(initialProject.name || "");
      setDescription(initialProject.description || "");
      return;
    }

    if (Array.isArray(projects) && projects.length > 0) {
      const stillExists = projects.some((p) => p._id === selectedProjectId);
      if (!selectedProjectId || !stillExists) {
        const first = projects[0];
        setSelectedProjectId(first._id);
        setTitle(first.name || "");
        setDescription(first.description || "");
      }
    }
  }, [isOpen, initialProject, projects, selectedProjectId]);

  if (!isOpen) return null;

  const handleProjectSelect = (id) => {
    setSelectedProjectId(id);
    const found = projects.find((p) => p._id === id);
    if (found) {
      setTitle(found.name || "");
      setDescription(found.description || "");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProjectId) {
      toast.error("Please select one of your websites first.");
      return;
    }
    if (!title.trim() || !tagline.trim()) {
      toast.error("Please provide a title and short tagline.");
      return;
    }

    const techTags = techTagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    setPublishing(true);
    try {
      const { data: fullProject } = await api.get(
        `/api/projects/${selectedProjectId}`
      );

      await publishToMarketplace({
        project: fullProject,
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim() || tagline.trim(),
        category,
        techTags,
        isFree,
        price,
        originalPrice,
      });
      onClose();
    } catch {
      // Error toast handled in AppContext
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-indigo-500/30 bg-[#0d1220] p-6 text-slate-100 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
            <RocketIcon size={16} />
            <span>Sell or Share a Website</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <XIcon size={16} />
          </button>
        </div>

        {/* Website Selector */}
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Select Website from Your Projects
          </label>
          {loadingList && projects.length === 0 ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400">
              <Loader2Icon size={13} className="animate-spin text-indigo-400" />
              <span>Loading your websites...</span>
            </div>
          ) : (
            <select
              value={selectedProjectId}
              onChange={(e) => handleProjectSelect(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              {projects.length > 0 ? (
                projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name || "Untitled Website"} (v{p.version || 1})
                  </option>
                ))
              ) : (
                <option value="">
                  No websites yet — generate one on Home first
                </option>
              )}
            </select>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Marketplace Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. StudentHub Academic Manager"
            className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Short Tagline
          </label>
          <input
            type="text"
            maxLength={140}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Modern student task & portfolio platform..."
            className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Pricing Model
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setIsFree(true)}
                className={`py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  isFree
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Free
              </button>
              <button
                type="button"
                onClick={() => setIsFree(false)}
                className={`py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  !isFree
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Paid
              </button>
            </div>
          </div>
        </div>

        {!isFree && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Sale Price (USD)
              </label>
              <div className="relative">
                <DollarSignIcon
                  size={12}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Original Value ($)
              </label>
              <input
                type="number"
                min={0}
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-white"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Tech Tags (comma-separated)
          </label>
          <input
            type="text"
            value={techTagsInput}
            onChange={(e) => setTechTagsInput(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Full Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-700 text-xs text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={publishing || !selectedProjectId}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {publishing ? (
              <>
                <Loader2Icon size={13} className="animate-spin" />
                <span>Publishing...</span>
              </>
            ) : (
              <span>Publish Live</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PublishModal;