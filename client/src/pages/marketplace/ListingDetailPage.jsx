import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  ShoppingBag,
  Star,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useAppContext } from "../../context/AppContext";

export default function ListingDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { user } = useAppContext();
  const {
    currentListing,
    loading,
    error,
    fetchListingByIdOrSlug,
    checkoutListing,
    submitReview,
    getDownloadUrl,
    openInStudio,
  } = useMarketplace();

  const [actionMsg, setActionMsg] = useState(null);
  const [actionErr, setActionErr] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!idOrSlug) return;
    fetchListingByIdOrSlug(idOrSlug).catch(() => {});
  }, [idOrSlug, fetchListingByIdOrSlug]);

  const listing = currentListing?.listing || currentListing;
  const reviews = currentListing?.reviews || listing?.reviews || [];
  const activeVersion =
    currentListing?.activeVersion || listing?.latestVersion || null;

  const listingId = listing?._id || idOrSlug;
  const isFree =
    listing?.pricingType === "free" || Number(listing?.price || 0) === 0;

  const notify = (msg, isError = false) => {
    if (isError) {
      setActionErr(msg);
      setActionMsg(null);
    } else {
      setActionMsg(msg);
      setActionErr(null);
    }
  };

  const handleCheckout = async () => {
    if (!user) {
      notify("Please sign in first to claim or purchase this project.", true);
      return;
    }
    setBusyAction(true);
    try {
      const res = await checkoutListing(listingId, {
        idempotencyKey: `checkout-${listingId}-${user._id || user.id || "me"}`,
      });
      if (res?.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      const licenceKey = res?.purchase?.licenseKey || res?.licenseKey;
      notify(
        licenceKey
          ? `Access granted! Licence key: ${licenceKey}`
          : "Project added to your library!"
      );
      await fetchListingByIdOrSlug(idOrSlug);
    } catch (err) {
      notify(err.message, true);
    } finally {
      setBusyAction(false);
    }
  };

  const handleDownload = async () => {
    if (!user) {
      notify("Please sign in to download this project bundle.", true);
      return;
    }
    setBusyAction(true);
    try {
      const res = await getDownloadUrl(listingId);
      const url = res?.downloadUrl || res?.url;
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        notify("Download started.");
      } else {
        notify("Download link generated.", false);
      }
    } catch (err) {
      notify(err.message, true);
    } finally {
      setBusyAction(false);
    }
  };

  const handleOpenInStudio = async () => {
    if (!user) {
      notify("Please sign in to open this project in Studio.", true);
      return;
    }
    setBusyAction(true);
    try {
      const res = await openInStudio(listingId);
      const projectId = res?.project?._id || res?.projectId || res?.id;
      if (projectId) {
        navigate(`/builder/${projectId}`);
      } else {
        notify("Imported into VibeSite Studio.", false);
      }
    } catch (err) {
      notify(err.message, true);
    } finally {
      setBusyAction(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      notify("Please sign in to submit a review.", true);
      return;
    }
    setBusyAction(true);
    try {
      await submitReview(listingId, {
        rating: Number(rating),
        comment: comment.trim(),
      });
      setComment("");
      notify("Review saved.");
      await fetchListingByIdOrSlug(idOrSlug);
    } catch (err) {
      notify(err.message, true);
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <button
          onClick={() => navigate("/marketplace")}
          className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </button>

        {loading && !listing && (
          <div className="h-64 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
        )}

        {error && !listing && (
          <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            {error}
          </div>
        )}

        {listing && (
          <>
            {/* Main Details & Actions */}
            <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 font-medium">
                      {listing.detectedFramework || listing.category || "Template"}
                    </span>
                    {activeVersion?.version && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-white/70">
                        v{activeVersion.version}
                      </span>
                    )}
                    <span className="text-xs text-white/50 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {Number(listing.averageRating || 0).toFixed(1)} (
                      {listing.reviewCount ?? reviews.length} reviews)
                    </span>
                  </div>

                  <h1 className="text-3xl font-bold">{listing.title}</h1>
                  <p className="text-white/70 max-w-2xl">
                    {listing.description || listing.shortSummary}
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-white/[0.04] border border-white/10 min-w-[230px] space-y-3">
                  <div className="text-2xl font-bold">
                    {isFree ? "Free" : `$${listing.price}`}
                  </div>

                  <button
                    disabled={busyAction}
                    onClick={handleCheckout}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {isFree ? "Claim Free Project" : "Buy Now"}
                  </button>

                  <button
                    disabled={busyAction}
                    onClick={handleOpenInStudio}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" /> Open in Studio
                  </button>

                  <button
                    disabled={busyAction}
                    onClick={handleDownload}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-sm font-medium cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Download Bundle
                  </button>
                </div>
              </div>

              {actionMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{actionMsg}</span>
                </div>
              )}

              {actionErr && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                  {actionErr}
                </div>
              )}

              {/* Tech Stack & Features */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
                <div>
                  <h2 className="text-sm font-semibold text-white/80 flex items-center gap-2 mb-2">
                    <Layers className="w-4 h-4 text-indigo-400" /> Tech Stack
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {(listing.techStack || listing.tags || []).length > 0 ? (
                      (listing.techStack || listing.tags).map((tech) => (
                        <span
                          key={tech}
                          className="text-xs px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-white/75"
                        >
                          {tech}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-white/40">Standard stack</span>
                    )}
                  </div>
                </div>

                <div>
                  <h2 className="text-sm font-semibold text-white/80 mb-2">
                    Key Features
                  </h2>
                  <ul className="space-y-1.5 text-sm text-white/65 list-disc list-inside">
                    {(listing.features || []).length > 0 ? (
                      listing.features.map((feat, i) => <li key={i}>{feat}</li>)
                    ) : (
                      <li>Ready-to-run project bundle compatible with VibeSite Studio</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>

            {/* Reviews Section */}
            <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
              <h2 className="text-xl font-bold">Reviews</h2>

              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n} className="bg-[#0b0b0f]">
                        {n} Stars
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience with this project..."
                    className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                  >
                    Post Review
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {reviews.length === 0 ? (
                  <p className="text-sm text-white/50">No reviews yet.</p>
                ) : (
                  reviews.map((rev, idx) => (
                    <div
                      key={rev._id || idx}
                      className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs text-white/60">
                        <span className="font-medium text-white/85">
                          {rev.reviewerName || rev.userName || "Verified Buyer"}
                        </span>
                        <span>★ {rev.rating}/5</span>
                      </div>
                      {rev.comment && (
                        <p className="text-sm text-white/75">{rev.comment}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}