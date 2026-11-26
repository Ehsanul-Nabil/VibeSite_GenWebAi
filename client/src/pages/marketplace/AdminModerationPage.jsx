import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, X } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";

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
    try {
      await moderateListing(listingId, {
        decision, // e.g., "approve" | "reject"
        status: decision === "approve" ? "approved" : "rejected",
        reason: notes[listingId] || "",
      });
      setFeedback(`Listing marked as ${decision === "approve" ? "approved" : "rejected"}.`);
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

        <h1 className="text-3xl font-bold">Marketplace Moderation</h1>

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
            {adminListings.map((item) => (
              <div
                key={item._id}
                className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
              >
                <div>
                  <h2 className="text-lg font-bold">{item.title}</h2>
                  <p className="text-sm text-white/60 mt-1">
                    {item.description || item.shortSummary}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    placeholder="Moderation note / rejection reason..."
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
                    <Check className="w-4 h-4" /> Approve
                  </button>
                  <button
                    onClick={() => handleDecision(item._id, "reject")}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold cursor-pointer"
                  >
                    <X className="w-4 h-4" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}