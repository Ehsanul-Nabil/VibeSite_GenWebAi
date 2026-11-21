import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRightIcon, TagIcon, RocketIcon, Loader2Icon } from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import ListingCard from "./ListingCard";
import ListingDetailsModal from "./ListingDetailsModal";
import PublishModal from "./PublishModal";

const HomeMarketplaceSection = ({ onOpenLogin }) => {
  const navigate = useNavigate();
  const {
    user,
    listings = [],
    loadingListings = false,
    loadMarketplaceListings,
    buyOrCloneListing,
  } = useAppContext() || {};

  const [selectedListing, setSelectedListing] = useState(null);
  const [openPublish, setOpenPublish] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    loadMarketplaceListings?.();
  }, [loadMarketplaceListings]);

  const safeListings = Array.isArray(listings) ? listings : [];

  const handleAcquire = async (listing) => {
    if (!user) {
      onOpenLogin?.();
      return;
    }
    setProcessingId(listing._id);
    try {
      await buyOrCloneListing?.(listing._id);
    } finally {
      setProcessingId(null);
    }
  };

  const handleSellClick = () => {
    if (!user) {
      onOpenLogin?.();
      return;
    }
    setOpenPublish(true);
  };

  return (
    <section className="relative max-w-7xl mx-auto px-6 py-16">
      <div className="rounded-3xl border border-slate-800/90 bg-gradient-to-b from-[#090d1a] to-[#05070e] p-6 md:p-10 shadow-2xl">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1.5">
              <TagIcon size={14} />
              <span>VibeSite Marketplace</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Buy &amp; Sell{" "}
              <span className="bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-500 bg-clip-text text-transparent">
                Community Websites
              </span>
            </h2>
            <p className="mt-1 text-xs md:text-sm text-slate-400">
              Builders share and sell production-ready React apps—clone full source code straight to your Studio.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSellClick}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-xs font-semibold text-indigo-300 cursor-pointer transition-all"
            >
              <RocketIcon size={14} />
              <span>Sell Your Website</span>
            </button>

            <button
              onClick={() => navigate("/marketplace")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-cyan-400 cursor-pointer transition-all"
            >
              <span>See all</span>
              <ArrowRightIcon size={14} />
            </button>
          </div>
        </div>

        {/* Cards Grid (Top 4 Featured Items) */}
        {loadingListings ? (
          <div className="py-12 flex justify-center">
            <Loader2Icon size={24} className="animate-spin text-indigo-400" />
          </div>
        ) : safeListings.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-800 rounded-2xl">
            <p className="text-xs text-slate-400">
              No websites listed yet. Be the first creator to publish from your projects!
            </p>
            <button
              onClick={handleSellClick}
              className="mt-3 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
            >
              + Publish First Website
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {safeListings.slice(0, 4).map((item, idx) => {
              const userId = user?._id || user?.id;
              return (
                <ListingCard
                  key={item._id}
                  item={item}
                  index={idx}
                  isOwner={Boolean(userId && item.sellerId === userId)}
                  isAlreadyBought={Boolean(
                    userId && item.buyers?.includes(userId)
                  )}
                  isProcessing={processingId === item._id}
                  onInspect={setSelectedListing}
                  onAcquire={handleAcquire}
                  onDelete={() => {}}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      <ListingDetailsModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
        onAcquire={handleAcquire}
      />

      <PublishModal
        isOpen={openPublish}
        onClose={() => setOpenPublish(false)}
      />
    </section>
  );
};

export default HomeMarketplaceSection;