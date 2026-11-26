import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, X, Sparkles, ShieldAlert } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";

function getAiSummary(item) {
  const ai = item?.moderation?.aiReview || item?.aiReview || {};
  const accuracy =
    ai.accuracyScore ??
    (ai.correctionRate !== undefined ? Math.max(0, 100 - Number(ai.correctionRate)) : null);
  const correctionRate =
    ai.correctionRate ??
    (accuracy !== null ? Math.max(0, 100 - Number(accuracy)) : null);
  const suggestions = Array.isArray(ai.suggestions)
    ? ai.suggestions
    : Array.isArray(ai.fixes)
    ? ai.fixes
    : [];
  const recommendation = ai.studioPermissionRecommendation || null;

  return {
    accuracy,
    correctionRate,
    suggestions,
    recommendation,
    feedback: item?.moderation?.feedback || "",
  };
}

export default function AdminModerationPage() {
  const navigate = useNavigate();
  const { adminListings, loading, error, fetchAdminListings, moderateListing } =
    useMarketplace();

  const [statusTab, setStatusTab] = useState("pending_approval");
  const [notes, setNotes] = useState({});
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    fetchAdminListings(statusTab).catch(() => {});
  }, [fetchAdminListings, statusTab]);

  const handleDecision = async (listingId, decision) => {
    const approved = decision === "approve";
    try {
      await moderateListing(listingId, {
        decision,
        status: approved ? "approved" : "rejected",
        studioUploadPermission: approved,
        reason: notes[listingId] || "",
      });
      setFeedback(
        approved
          ? "Listing approved and VibeSite Studio upload permission granted."
          : "Listing rejected and sent back with moderation notes."
      );
      await fetchAdminListings(statusTab);
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <button
          onClick={() => navigate("/marketplace")}
          className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </button>

        <div>
          <h1 className="text-3xl font-bold">Marketplace Moderation</h1>
          <p className="text-sm text-white/60 mt-1">
            Review AI accuracy/correction metrics and seller suggestions, then grant or deny VibeSite Studio upload permission.
          </p>
        </div>

        <div className="flex gap-2">
          {["pending_approval", "approved", "rejected"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusTab(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                statusTab === st
                  ? "bg-indigo-600 text-white"
                  : "bg-white/10 text-white/70"
              }`}
            >
              {st.replace("_", " ")}
            </button>
          ))}
        </div>

        {feedback && (
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-sm">
            {feedback}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="h-40 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
        ) : adminListings.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/10 text-center text-white/60">
            No listings in {statusTab.replace("_", " ")}.
          </div>
        ) : (
          <div className="space-y-4">
            {adminListings.map((item) => {
              const ai = getAiSummary(item);
              const warnings = Array.isArray(item?.securityScan?.warnings)
                ? item.securityScan.warnings
                : [];

              return (
                <div
                  key={item._id}
                  className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold">{item.title}</h2>
                      <p className="text-sm text-white/60 mt-1">
                        {item.description || item.shortSummary}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {item.detectedFramework && (
                        <span className="px-2.5 py-1 rounded-full bg-white/10 text-white/80">
                          {item.detectedFramework}
                        </span>
                      )}
                      <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-200 capitalize">
                        {(item.status || "pending_approval").replace("_", " ")}
                      </span>
                    </div>
                  </div>

                  {/* AI Review Metrics & Suggestions */}
                  {(ai.accuracy !== null ||
                    ai.correctionRate !== null ||
                    ai.suggestions.length > 0 ||
                    ai.feedback) && (
                    <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-indigo-200 font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 shrink-0" />
                          AI Review Report
                        </span>
                        <div className="flex flex-wrap gap-3 font-normal text-indigo-100">
                          {ai.accuracy !== null && (
                            <span>
                              Accuracy: <strong>{ai.accuracy}%</strong>
                            </span>
                          )}
                          {ai.correctionRate !== null && (
                            <span>
                              Correction Rate: <strong>{ai.correctionRate}%</strong>
                            </span>
                          )}
                          {ai.recommendation && (
                            <span>
                              AI Signal:{" "}
                              <strong className="capitalize">
                                {ai.recommendation.replace(/_/g, " ")}
                              </strong>
                            </span>
                          )}
                        </div>
                      </div>

                      {ai.feedback && (
                        <p className="text-white/80">{ai.feedback}</p>
                      )}

                      {ai.suggestions.length > 0 && (
                        <div>
                          <div className="font-medium text-indigo-200 mb-1">
                            AI Modification Suggestions:
                          </div>
                          <ul className="list-disc pl-5 space-y-1 text-white/80">
                            {ai.suggestions.map((sug, idx) => (
                              <li key={idx}>{sug}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {warnings.length > 0 && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{warnings.join(" • ")}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      placeholder="Admin note / VibeSite Studio permission note..."
                      value={notes[item._id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [item._id]: e.target.value }))
                      }
                      className="flex-1 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
                    />
                    <button
                      onClick={() => handleDecision(item._id, "approve")}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Approve & Grant Studio Access
                    </button>
                    <button
                      onClick={() => handleDecision(item._id, "reject")}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Reject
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