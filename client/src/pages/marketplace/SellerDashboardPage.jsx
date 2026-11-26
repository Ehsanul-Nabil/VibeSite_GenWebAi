import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  PlusCircle,
  Send,
  UploadCloud,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";

function getSellerReviewDetails(item) {
  const ai = item?.moderation?.aiReview || item?.aiReview || {};
  const accuracy =
    ai.accuracyScore ??
    (ai.correctionRate !== undefined
      ? Math.max(0, 100 - Number(ai.correctionRate))
      : null);
  const correctionRate =
    ai.correctionRate ??
    (accuracy !== null ? Math.max(0, 100 - Number(accuracy)) : null);
  const suggestions = Array.isArray(ai.suggestions)
    ? ai.suggestions
    : Array.isArray(ai.fixes)
    ? ai.fixes
    : [];

  let studioPermissionLabel = "Pending Admin Review";
  let studioPermissionTone =
    "bg-amber-500/15 text-amber-200 border-amber-500/30";

  if (typeof item?.moderation?.studioUploadPermission === "boolean") {
    if (item.moderation.studioUploadPermission && item.status === "approved") {
      studioPermissionLabel = "VibeSite Studio Permission: Granted";
      studioPermissionTone =
        "bg-emerald-500/15 text-emerald-200 border-emerald-500/30";
    } else if (item.status === "rejected") {
      studioPermissionLabel = "VibeSite Studio Permission: Denied";
      studioPermissionTone =
        "bg-rose-500/15 text-rose-200 border-rose-500/30";
    }
  } else if (item.status === "approved") {
    studioPermissionLabel = "VibeSite Studio Permission: Granted";
    studioPermissionTone =
      "bg-emerald-500/15 text-emerald-200 border-emerald-500/30";
  } else if (item.status === "rejected") {
    studioPermissionLabel = "VibeSite Studio Permission: Denied";
    studioPermissionTone =
      "bg-rose-500/15 text-rose-200 border-rose-500/30";
  }

  return {
    accuracy,
    correctionRate,
    suggestions,
    feedback: item?.moderation?.feedback || "",
    studioPermissionLabel,
    studioPermissionTone,
  };
}

export default function SellerDashboardPage() {
  const navigate = useNavigate();
  const {
    sellerListings,
    sellerStats,
    loading,
    error,
    fetchSellerDashboard,
    updateListing,
    publishNewVersion,
  } = useMarketplace();

  const [statusFilter, setStatusFilter] = useState("");
  const [versionInputs, setVersionInputs] = useState({});
  const [versionFiles, setVersionFiles] = useState({});
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    fetchSellerDashboard(statusFilter).catch(() => {});
  }, [fetchSellerDashboard, statusFilter]);

  const handleResubmit = async (listingId) => {
    try {
      await updateListing(listingId, {
        status: "pending_approval",
        submitForApproval: true,
      });
      setNotice(
        "Listing submitted for AI review and queued for Admin VibeSite Studio permission."
      );
      await fetchSellerDashboard(statusFilter);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const handleReleaseVersion = async (listingId) => {
    const version = (versionInputs[listingId] || "").trim();
    const file = versionFiles[listingId];
    if (!version) {
      setNotice("Enter a version number (e.g., 1.1.0) first.");
      return;
    }
    try {
      if (file) {
        const fd = new FormData();
        fd.append("version", version);
        fd.append("bundle", file);
        await publishNewVersion(listingId, fd);
      } else {
        await publishNewVersion(listingId, { version });
      }
      setNotice(
        `Version ${version} released and sent for AI + Admin review.`
      );
      setVersionInputs((prev) => ({ ...prev, [listingId]: "" }));
      setVersionFiles((prev) => ({ ...prev, [listingId]: null }));
      await fetchSellerDashboard(statusFilter);
    } catch (err) {
      setNotice(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <button
              onClick={() => navigate("/marketplace")}
              className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Marketplace
            </button>
            <h1 className="text-3xl font-bold">Seller Dashboard</h1>
          </div>

          <button
            onClick={() => navigate("/marketplace/publish")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold self-start cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> New Listing
          </button>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="text-xs text-white/50">Total Listings</div>
            <div className="text-2xl font-bold mt-1">
              {sellerStats?.totalListings ?? sellerListings.length}
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="text-xs text-white/50">Total Sales</div>
            <div className="text-2xl font-bold mt-1">
              {sellerStats?.totalSales ?? 0}
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="text-xs text-white/50">Net Earnings</div>
            <div className="text-2xl font-bold mt-1">
              ${Number(sellerStats?.netEarnings ?? 0).toFixed(2)}
            </div>
          </div>
        </div>

        {/* Status Filter */}
        <div className="flex flex-wrap gap-2">
          {["", "draft", "pending_approval", "approved", "rejected"].map((st) => (
            <button
              key={st || "all"}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                statusFilter === st
                  ? "bg-indigo-600 text-white"
                  : "bg-white/10 text-white/70 hover:bg-white/15"
              }`}
            >
              {st ? st.replace("_", " ") : "All"}
            </button>
          ))}
        </div>

        {notice && (
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-sm">
            {notice}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="h-40 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
        ) : sellerListings.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/10 text-center text-white/60">
            No listings in this view.
          </div>
        ) : (
          <div className="space-y-4">
            {sellerListings.map((item) => {
              const details = getSellerReviewDetails(item);

              return (
                <div
                  key={item._id}
                  className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-bold">{item.title}</h2>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-white/80 capitalize">
                          {(item.status || "draft").replace("_", " ")}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full border ${details.studioPermissionTone}`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {details.studioPermissionLabel}
                        </span>
                      </div>

                      <p className="text-sm text-white/60">
                        {item.shortSummary || item.description}
                      </p>

                      {(details.accuracy !== null ||
                        details.correctionRate !== null ||
                        details.feedback ||
                        details.suggestions.length > 0) && (
                        <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-100 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-200">
                              <Sparkles className="w-4 h-4 shrink-0" />
                              AI Review & Moderation Feedback
                            </span>
                            <div className="flex flex-wrap gap-3">
                              {details.accuracy !== null && (
                                <span>
                                  Accuracy: <strong>{details.accuracy}%</strong>
                                </span>
                              )}
                              {details.correctionRate !== null && (
                                <span>
                                  Correction Rate:{" "}
                                  <strong>{details.correctionRate}%</strong>
                                </span>
                              )}
                            </div>
                          </div>

                          {details.feedback && (
                            <p className="text-white/80">{details.feedback}</p>
                          )}

                          {details.suggestions.length > 0 && (
                            <div>
                              <div className="font-medium text-indigo-200 mb-1">
                                Suggested Modifications:
                              </div>
                              <ul className="list-disc pl-5 space-y-1 text-white/80">
                                {details.suggestions.map((sug, idx) => (
                                  <li key={idx}>{sug}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {(item.status === "draft" || item.status === "rejected") && (
                      <button
                        onClick={() => handleResubmit(item._id)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold self-start cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Submit for AI & Admin Review
                      </button>
                    )}
                  </div>

                  {/* New Version Bar */}
                  <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                    <input
                      type="text"
                      placeholder="Version (e.g. 1.1.0)"
                      value={versionInputs[item._id] || ""}
                      onChange={(e) =>
                        setVersionInputs((prev) => ({
                          ...prev,
                          [item._id]: e.target.value,
                        }))
                      }
                      className="sm:w-40 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs"
                    />
                    <input
                      type="file"
                      accept=".zip,application/zip"
                      onChange={(e) =>
                        setVersionFiles((prev) => ({
                          ...prev,
                          [item._id]: e.target.files?.[0] || null,
                        }))
                      }
                      className="flex-1 text-xs text-white/70 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-white/10 file:text-white"
                    />
                    <button
                      onClick={() => handleReleaseVersion(item._id)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
                    >
                      <UploadCloud className="w-3.5 h-3.5" /> Release Version
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}