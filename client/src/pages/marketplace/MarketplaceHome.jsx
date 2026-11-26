import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Store, PlusCircle, PackageCheck, ShieldCheck, Search } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useAppContext } from "../../context/AppContext";

export default function MarketplaceHome() {
  const navigate = useNavigate();
  const { user } = useAppContext();
  const { listings, loading, error, fetchListings } = useMarketplace();

  const [search, setSearch] = useState("");
  const [pricingFilter, setPricingFilter] = useState("");

  useEffect(() => {
    fetchListings({ q: search, pricingType: pricingFilter }).catch(() => {});
  }, [fetchListings, search, pricingFilter]);

  return (
    <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header & Quick Navigation */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">VibeSite Marketplace</h1>
              <p className="text-sm text-white/60">
                Discover full-stack templates, publish projects, or open code directly in Studio.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate("/marketplace/publish")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" /> Publish Project
            </button>
            <button
              onClick={() => navigate("/marketplace/seller")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
            >
              Seller Dashboard
            </button>
            <button
              onClick={() => navigate("/marketplace/purchases")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
            >
              <PackageCheck className="w-4 h-4" /> My Purchases
            </button>
            {String(user?.role || "").toLowerCase() === "admin" && (
              <button
                onClick={() => navigate("/marketplace/admin")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-sm font-medium cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" /> Moderation
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates, frameworks, or tags..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
          <select
            value={pricingFilter}
            onChange={(e) => setPricingFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
          >
            <option value="" className="bg-[#0b0b0f]">All Pricing</option>
            <option value="free" className="bg-[#0b0b0f]">Free</option>
            <option value="paid" className="bg-[#0b0b0f]">Paid</option>
          </select>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Listings Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-white/[0.02] border border-white/10 text-white/60">
            No approved marketplace listings found yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {listings.map((item) => {
              const idOrSlug = item.slug || item._id;
              const isFree = item.pricingType === "free" || Number(item.price || 0) === 0;
              return (
                <div
                  key={item._id}
                  onClick={() => navigate(`/marketplace/listings/${idOrSlug}`)}
                  className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-indigo-500/40 transition flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 font-medium">
                        {item.detectedFramework || item.category || "Full-Stack"}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {isFree ? "Free" : `$${item.price}`}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold">{item.title}</h2>
                    <p className="text-sm text-white/60 mt-1.5 line-clamp-2">
                      {item.shortSummary || item.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/50">
                    <span>{item.salesCount ?? 0} sales</span>
                    <span>★ {Number(item.averageRating || 0).toFixed(1)}</span>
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