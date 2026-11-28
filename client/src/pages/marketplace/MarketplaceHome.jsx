// import React, { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   Store,
//   PlusCircle,
//   PackageCheck,
//   ShieldCheck,
//   Search,
//   ArrowUpRight,
//   Layers,
//   ChevronLeft,
//   ChevronRight,
//   RotateCcw,
// } from "lucide-react";
// import { useMarketplace } from "../../context/MarketplaceContext";
// import { useAppContext } from "../../context/AppContext";

// const CATEGORY_TABS = [
//   { key: "all", label: "All Projects" },
//   { key: "websites", label: "Websites" },
//   { key: "saas", label: "SaaS" },
//   { key: "dashboards", label: "Dashboards" },
//   { key: "ecommerce", label: "E-Commerce" },
//   { key: "mern", label: "MERN" },
//   { key: "nextjs", label: "Next.js" },
//   { key: "other", label: "Other" },
// ];

// const CATEGORY_LABELS = {
//   websites: "Websites",
//   saas: "SaaS",
//   dashboards: "Dashboards",
//   ecommerce: "E-Commerce",
//   mern: "MERN",
//   nextjs: "Next.js",
//   other: "Other",
// };

// function formatPrice(item) {
//   const amount = Number(item?.priceAmount ?? item?.price ?? 0);
//   if (item?.pricingType === "free" || amount <= 0) {
//     return "Free";
//   }
//   const currency = item?.currency || "USD";
//   const prefix = currency === "USD" ? "$" : `${currency} `;
//   return `${prefix}${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
// }

// function getPreviewImage(item) {
//   if (item?.thumbnailUrl && String(item.thumbnailUrl).trim()) {
//     return String(item.thumbnailUrl).trim();
//   }
//   const firstShot = Array.isArray(item?.screenshots) ? item.screenshots[0] : null;
//   if (typeof firstShot === "string" && firstShot.trim()) {
//     return firstShot.trim();
//   }
//   if (firstShot?.url && String(firstShot.url).trim()) {
//     return String(firstShot.url).trim();
//   }
//   return "";
// }

// function getStackBadges(item) {
//   const combined = [
//     ...(Array.isArray(item?.builtWith) ? item.builtWith : []),
//     ...(Array.isArray(item?.techStack) ? item.techStack : []),
//   ];
//   const unique = Array.from(
//     new Set(combined.map((s) => String(s).trim()).filter(Boolean))
//   );
//   return unique.slice(0, 3);
// }

// export default function MarketplaceHome() {
//   const navigate = useNavigate();
//   const { user } = useAppContext();
//   const { listings, pagination, loading, error, fetchListings } = useMarketplace();

//   const [searchInput, setSearchInput] = useState("");
//   const [debouncedSearch, setDebouncedSearch] = useState("");
//   const [selectedCategory, setSelectedCategory] = useState("all");
//   const [pricingFilter, setPricingFilter] = useState("all");
//   const [sortBy, setSortBy] = useState("trending");
//   const [page, setPage] = useState(1);
//   const [brokenImages, setBrokenImages] = useState({});

//   useEffect(() => {
//     const timer = setTimeout(() => {
//       setDebouncedSearch(searchInput.trim());
//       setPage(1);
//     }, 250);
//     return () => clearTimeout(timer);
//   }, [searchInput]);

//   useEffect(() => {
//     fetchListings({
//       q: debouncedSearch,
//       category: selectedCategory,
//       pricingType: pricingFilter,
//       sort: sortBy,
//       page,
//       limit: 12,
//     }).catch(() => {});
//   }, [fetchListings, debouncedSearch, selectedCategory, pricingFilter, sortBy, page]);

//   const handleCategoryChange = (catKey) => {
//     setSelectedCategory(catKey);
//     setPage(1);
//   };

//   const handlePricingChange = (val) => {
//     setPricingFilter(val);
//     setPage(1);
//   };

//   const handleSortChange = (val) => {
//     setSortBy(val);
//     setPage(1);
//   };

//   const handleResetFilters = () => {
//     setSearchInput("");
//     setDebouncedSearch("");
//     setSelectedCategory("all");
//     setPricingFilter("all");
//     setSortBy("trending");
//     setPage(1);
//   };

//   const hasActiveFilters =
//     Boolean(debouncedSearch) ||
//     selectedCategory !== "all" ||
//     pricingFilter !== "all" ||
//     sortBy !== "trending";

//   const totalPages = pagination?.totalPages || 1;
//   const totalItems = pagination?.total ?? listings.length;

//   return (
//     <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
//       <div className="max-w-6xl mx-auto space-y-8">
//         {/* Header & Quick Navigation */}
//         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
//           <div className="flex items-center gap-3">
//             <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
//               <Store className="w-6 h-6" />
//             </div>
//             <div>
//               <h1 className="text-3xl font-bold">VibeSite Marketplace</h1>
//               <p className="text-sm text-white/60">
//                 Discover full-stack templates, publish projects, or open code directly in Studio.
//               </p>
//             </div>
//           </div>

//           <div className="flex flex-wrap items-center gap-3">
//             <button
//               type="button"
//               onClick={() => navigate("/marketplace/publish")}
//               className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold cursor-pointer"
//             >
//               <PlusCircle className="w-4 h-4" /> Publish Project
//             </button>
//             <button
//               type="button"
//               onClick={() => navigate("/marketplace/seller")}
//               className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
//             >
//               Seller Dashboard
//             </button>
//             <button
//               type="button"
//               onClick={() => navigate("/marketplace/purchases")}
//               className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
//             >
//               <PackageCheck className="w-4 h-4" /> My Purchases
//             </button>
//             {String(user?.role || "").toLowerCase() === "admin" && (
//               <button
//                 type="button"
//                 onClick={() => navigate("/marketplace/admin")}
//                 className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-sm font-medium cursor-pointer"
//               >
//                 <ShieldCheck className="w-4 h-4" /> Moderation
//               </button>
//             )}
//           </div>
//         </div>

//         {/* Category Filter Tabs */}
//         <div className="flex items-center gap-2 overflow-x-auto pb-1">
//           {CATEGORY_TABS.map((tab) => {
//             const active = selectedCategory === tab.key;
//             return (
//               <button
//                 key={tab.key}
//                 type="button"
//                 onClick={() => handleCategoryChange(tab.key)}
//                 className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
//                   active
//                     ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30"
//                     : "bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white border border-white/10"
//                 }`}
//               >
//                 {tab.label}
//               </button>
//             );
//           })}
//         </div>

//         {/* Search, Pricing & Sort Bar */}
//         <div className="flex flex-col md:flex-row gap-3">
//           <div className="relative flex-1">
//             <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
//             <input
//               type="text"
//               value={searchInput}
//               onChange={(e) => setSearchInput(e.target.value)}
//               placeholder="Search templates, frameworks, tools, or tags..."
//               className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//             />
//           </div>

//           <select
//             value={pricingFilter}
//             onChange={(e) => handlePricingChange(e.target.value)}
//             className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//           >
//             <option value="all" className="bg-[#0b0b0f]">
//               All Pricing
//             </option>
//             <option value="free" className="bg-[#0b0b0f]">
//               Free
//             </option>
//             <option value="paid" className="bg-[#0b0b0f]">
//               Paid
//             </option>
//           </select>

//           <select
//             value={sortBy}
//             onChange={(e) => handleSortChange(e.target.value)}
//             className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//           >
//             <option value="trending" className="bg-[#0b0b0f]">
//               Sort: Trending
//             </option>
//             <option value="newest" className="bg-[#0b0b0f]">
//               Sort: Newest
//             </option>
//             <option value="rating" className="bg-[#0b0b0f]">
//               Sort: Top Rated
//             </option>
//             <option value="price_asc" className="bg-[#0b0b0f]">
//               Price: Low to High
//             </option>
//             <option value="price_desc" className="bg-[#0b0b0f]">
//               Price: High to Low
//             </option>
//           </select>

//           {hasActiveFilters && (
//             <button
//               type="button"
//               onClick={handleResetFilters}
//               className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-white/75 cursor-pointer"
//             >
//               <RotateCcw className="w-3.5 h-3.5" /> Reset
//             </button>
//           )}
//         </div>

//         {/* Active Result Count */}
//         <div className="flex items-center justify-between text-xs text-white/55">
//           <span>
//             Showing <strong className="text-white/90">{listings.length}</strong> of{" "}
//             <strong className="text-white/90">{totalItems}</strong> approved{" "}
//             {totalItems === 1 ? "project" : "projects"}
//             {selectedCategory !== "all" &&
//               ` in ${CATEGORY_LABELS[selectedCategory] || selectedCategory}`}
//           </span>
//           {totalPages > 1 && (
//             <span>
//               Page {page} of {totalPages}
//             </span>
//           )}
//         </div>

//         {error && (
//           <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
//             {error}
//           </div>
//         )}

//         {/* Listings Showcase Grid */}
//         {loading ? (
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             {[1, 2, 3, 4, 5, 6].map((n) => (
//               <div
//                 key={n}
//                 className="h-80 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse"
//               />
//             ))}
//           </div>
//         ) : listings.length === 0 ? (
//           <div className="p-12 text-center rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
//             <p className="text-white/70 text-sm">
//               No approved projects match your current filters.
//             </p>
//             {hasActiveFilters && (
//               <button
//                 type="button"
//                 onClick={handleResetFilters}
//                 className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold cursor-pointer"
//               >
//                 Clear Filters
//               </button>
//             )}
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             {listings.map((item) => {
//               const idOrSlug = item.slug || item._id;
//               const rawPreviewUrl = getPreviewImage(item);
//               const showImage = Boolean(rawPreviewUrl && !brokenImages[item._id]);
//               const stackBadges = getStackBadges(item);
//               const categoryLabel =
//                 CATEGORY_LABELS[item.category] || item.category || "Project";
//               const ratingValue = Number(item.ratingAvg ?? item.averageRating ?? 0);

//               return (
//                 <article
//                   key={item._id}
//                   onClick={() => navigate(`/marketplace/listings/${idOrSlug}`)}
//                   className="group rounded-2xl bg-white/[0.03] border border-white/10 hover:border-indigo-500/50 transition flex flex-col justify-between overflow-hidden cursor-pointer"
//                 >
//                   <div>
//                     {/* Preview Banner */}
//                     <div className="h-40 w-full bg-gradient-to-br from-indigo-500/15 via-white/[0.03] to-purple-500/10 border-b border-white/10 relative overflow-hidden flex items-center justify-center">
//                       {showImage ? (
//                         <img
//                           src={rawPreviewUrl}
//                           alt={item.title}
//                           loading="lazy"
//                           onError={() =>
//                             setBrokenImages((prev) => ({
//                               ...prev,
//                               [item._id]: true,
//                             }))
//                           }
//                           className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
//                         />
//                       ) : (
//                         <div className="flex flex-col items-center gap-2 text-white/35">
//                           <Layers className="w-7 h-7" />
//                           <span className="text-[11px] font-medium uppercase tracking-wider">
//                             {item.detectedFramework || categoryLabel}
//                           </span>
//                         </div>
//                       )}

//                       <span className="absolute top-3 left-3 text-[11px] px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm border border-white/10 text-indigo-200 font-medium">
//                         {categoryLabel}
//                       </span>

//                       <span className="absolute top-3 right-3 text-xs px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm border border-white/10 font-semibold text-white">
//                         {formatPrice(item)}
//                       </span>
//                     </div>

//                     {/* Card Body */}
//                     <div className="p-5">
//                       <div className="flex items-center justify-between gap-2 text-xs text-white/50 mb-2">
//                         <span className="truncate">
//                           {item.detectedFramework || "Web Project"}
//                         </span>
//                         {item.sellerName && (
//                           <span className="truncate max-w-[120px]">
//                             by {item.sellerName}
//                           </span>
//                         )}
//                       </div>

//                       <h2 className="text-lg font-bold group-hover:text-indigo-300 transition line-clamp-1">
//                         {item.title}
//                       </h2>

//                       <p className="text-sm text-white/60 mt-1.5 line-clamp-2">
//                         {item.shortSummary || item.description}
//                       </p>

//                       {stackBadges.length > 0 && (
//                         <div className="flex flex-wrap gap-1.5 mt-3.5">
//                           {stackBadges.map((badge) => (
//                             <span
//                               key={badge}
//                               className="text-[11px] px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-white/75"
//                             >
//                               {badge}
//                             </span>
//                           ))}
//                         </div>
//                       )}
//                     </div>
//                   </div>

//                   {/* Card Footer */}
//                   <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-between text-xs">
//                     <div className="flex items-center gap-3 text-white/55">
//                       <span>{item.salesCount ?? 0} sales</span>
//                       <span>★ {ratingValue.toFixed(1)}</span>
//                     </div>

//                     <span className="inline-flex items-center gap-1 font-semibold text-indigo-300 group-hover:text-indigo-200">
//                       View project <ArrowUpRight className="w-3.5 h-3.5" />
//                     </span>
//                   </div>
//                 </article>
//               );
//             })}
//           </div>
//         )}

//         {/* Pagination */}
//         {totalPages > 1 && (
//           <div className="flex items-center justify-center gap-3 pt-2">
//             <button
//               type="button"
//               disabled={page <= 1 || loading}
//               onClick={() => setPage((p) => Math.max(1, p - 1))}
//               className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-40 border border-white/10 text-xs font-medium cursor-pointer"
//             >
//               <ChevronLeft className="w-4 h-4" /> Previous
//             </button>
//             <span className="text-xs text-white/65">
//               Page <strong className="text-white">{page}</strong> of{" "}
//               <strong className="text-white">{totalPages}</strong>
//             </span>
//             <button
//               type="button"
//               disabled={page >= totalPages || loading}
//               onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
//               className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-40 border border-white/10 text-xs font-medium cursor-pointer"
//             >
//               Next <ChevronRight className="w-4 h-4" />
//             </button>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Store,
  PlusCircle,
  PackageCheck,
  ShieldCheck,
  Search,
  ArrowUpRight,
  Layers,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useAppContext } from "../../context/AppContext";
import MarketplaceLayout from "../../components/MarketplaceLayout";

const CATEGORY_TABS = [
  { key: "all", label: "All Projects" },
  { key: "websites", label: "Websites" },
  { key: "saas", label: "SaaS" },
  { key: "dashboards", label: "Dashboards" },
  { key: "ecommerce", label: "E-Commerce" },
  { key: "mern", label: "MERN" },
  { key: "nextjs", label: "Next.js" },
  { key: "other", label: "Other" },
];

const CATEGORY_LABELS = {
  websites: "Websites",
  saas: "SaaS",
  dashboards: "Dashboards",
  ecommerce: "E-Commerce",
  mern: "MERN",
  nextjs: "Next.js",
  other: "Other",
};

function formatPrice(item) {
  const amount = Number(item?.priceAmount ?? item?.price ?? 0);
  if (item?.pricingType === "free" || amount <= 0) {
    return "Free";
  }
  const currency = item?.currency || "USD";
  const prefix = currency === "USD" ? "$" : `${currency} `;
  return `${prefix}${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
}

function getPreviewImage(item) {
  if (item?.thumbnailUrl && String(item.thumbnailUrl).trim()) {
    return String(item.thumbnailUrl).trim();
  }
  const firstShot = Array.isArray(item?.screenshots) ? item.screenshots[0] : null;
  if (typeof firstShot === "string" && firstShot.trim()) {
    return firstShot.trim();
  }
  if (firstShot?.url && String(firstShot.url).trim()) {
    return firstShot.url.trim();
  }
  return "";
}

function getStackBadges(item) {
  const combined = [
    ...(Array.isArray(item?.builtWith) ? item.builtWith : []),
    ...(Array.isArray(item?.techStack) ? item.techStack : []),
  ];
  const unique = Array.from(
    new Set(combined.map((s) => String(s).trim()).filter(Boolean))
  );
  return unique.slice(0, 3);
}

export default function MarketplaceHome() {
  const navigate = useNavigate();
  const { user } = useAppContext();
  const { listings, pagination, loading, error, fetchListings } = useMarketplace();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [pricingFilter, setPricingFilter] = useState("all");
  const [sortBy, setSortBy] = useState("trending");
  const [page, setPage] = useState(1);
  const [brokenImages, setBrokenImages] = useState({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    fetchListings({
      q: debouncedSearch,
      category: selectedCategory,
      pricingType: pricingFilter,
      sort: sortBy,
      page,
      limit: 12,
    }).catch(() => {});
  }, [fetchListings, debouncedSearch, selectedCategory, pricingFilter, sortBy, page]);

  const handleCategoryChange = (catKey) => {
    setSelectedCategory(catKey);
    setPage(1);
  };

  const handlePricingChange = (val) => {
    setPricingFilter(val);
    setPage(1);
  };

  const handleSortChange = (val) => {
    setSortBy(val);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedCategory("all");
    setPricingFilter("all");
    setSortBy("trending");
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    selectedCategory !== "all" ||
    pricingFilter !== "all" ||
    sortBy !== "trending";

  const safeListings = Array.isArray(listings) ? listings : [];
  const totalPages = Math.max(1, Number(pagination?.totalPages || 1));
  const totalItems = Number(pagination?.total ?? safeListings.length);

  return (
    <MarketplaceLayout page="home">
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
                type="button"
                onClick={() => navigate("/marketplace/publish")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" /> Publish Project
              </button>
              <button
                type="button"
                onClick={() => navigate("/marketplace/seller")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
              >
                Seller Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigate("/marketplace/purchases")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
              >
                <PackageCheck className="w-4 h-4" /> My Purchases
              </button>
              {String(user?.role || "").toLowerCase() === "admin" && (
                <button
                  type="button"
                  onClick={() => navigate("/marketplace/admin")}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-sm font-medium cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" /> Moderation
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORY_TABS.map((tab) => {
              const active = selectedCategory === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleCategoryChange(tab.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30"
                      : "bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white border border-white/10"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search, Pricing & Sort Bar */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search templates, frameworks, tools, or tags..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={pricingFilter}
              onChange={(e) => handlePricingChange(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
            >
              <option value="all" className="bg-[#0b0b0f]">
                All Pricing
              </option>
              <option value="free" className="bg-[#0b0b0f]">
                Free
              </option>
              <option value="paid" className="bg-[#0b0b0f]">
                Paid
              </option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
            >
              <option value="trending" className="bg-[#0b0b0f]">
                Sort: Trending
              </option>
              <option value="newest" className="bg-[#0b0b0f]">
                Sort: Newest
              </option>
              <option value="rating" className="bg-[#0b0b0f]">
                Sort: Top Rated
              </option>
              <option value="price_asc" className="bg-[#0b0b0f]">
                Price: Low to High
              </option>
              <option value="price_desc" className="bg-[#0b0b0f]">
                Price: High to Low
              </option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-white/75 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>

          {/* Active Result Count */}
          <div className="flex items-center justify-between text-xs text-white/55">
            <span>
              Showing <strong className="text-white/90">{safeListings.length}</strong> of{" "}
              <strong className="text-white/90">{totalItems}</strong> approved{" "}
              {totalItems === 1 ? "project" : "projects"}
              {selectedCategory !== "all" &&
                ` in ${CATEGORY_LABELS[selectedCategory] || selectedCategory}`}
            </span>
            {totalPages > 1 && (
              <span>
                Page {page} of {totalPages}
              </span>
            )}
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              {error}
            </div>
          )}

          {/* Listings Showcase Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : safeListings.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
              <p className="text-white/70 text-sm">
                No approved projects match your current filters.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {safeListings.map((item, idx) => {
                const key = item?._id || item?.id || item?.slug || idx;
                const idOrSlug = item?.slug || item?._id || item?.id;
                const rawPreviewUrl = getPreviewImage(item);
                const showImage = Boolean(rawPreviewUrl && !brokenImages[key]);
                const stackBadges = getStackBadges(item);
                const categoryLabel =
                  CATEGORY_LABELS[item?.category] || item?.category || "Project";
                const ratingValue = Number(item?.ratingAvg ?? item?.averageRating ?? 0);

                return (
                  <article
                    key={key}
                    onClick={() => idOrSlug && navigate(`/marketplace/listings/${idOrSlug}`)}
                    className="group rounded-2xl bg-white/[0.03] border border-white/10 hover:border-indigo-500/50 transition flex flex-col justify-between overflow-hidden cursor-pointer"
                  >
                    <div>
                      {/* Preview Banner */}
                      <div className="h-40 w-full bg-gradient-to-br from-indigo-500/15 via-white/[0.03] to-purple-500/10 border-b border-white/10 relative overflow-hidden flex items-center justify-center">
                        {showImage ? (
                          <img
                            src={rawPreviewUrl}
                            alt={item?.title || "Marketplace project"}
                            loading="lazy"
                            onError={() =>
                              setBrokenImages((prev) => ({
                                ...prev,
                                [key]: true,
                              }))
                            }
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-white/35">
                            <Layers className="w-7 h-7" />
                            <span className="text-[11px] font-medium uppercase tracking-wider">
                              {item?.detectedFramework || categoryLabel}
                            </span>
                          </div>
                        )}

                        <span className="absolute top-3 left-3 text-[11px] px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm border border-white/10 text-indigo-200 font-medium">
                          {categoryLabel}
                        </span>

                        <span className="absolute top-3 right-3 text-xs px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm border border-white/10 font-semibold text-white">
                          {formatPrice(item)}
                        </span>
                      </div>

                      {/* Card Body */}
                      <div className="p-5">
                        <div className="flex items-center justify-between gap-2 text-xs text-white/50 mb-2">
                          <span className="truncate">
                            {item?.detectedFramework || "Web Project"}
                          </span>
                          {item?.sellerName && (
                            <span className="truncate max-w-[120px]">
                              by {item.sellerName}
                            </span>
                          )}
                        </div>

                        <h2 className="text-lg font-bold group-hover:text-indigo-300 transition line-clamp-1">
                          {item?.title || "Untitled Project"}
                        </h2>

                        <p className="text-sm text-white/60 mt-1.5 line-clamp-2">
                          {item?.shortSummary || item?.description || ""}
                        </p>

                        {stackBadges.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-3.5">
                            {stackBadges.map((badge) => (
                              <span
                                key={badge}
                                className="text-[11px] px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-white/75"
                              >
                                {badge}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3 text-white/55">
                        <span>{item?.salesCount ?? 0} sales</span>
                        <span>★ {ratingValue.toFixed(1)}</span>
                      </div>

                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-300 group-hover:text-indigo-200">
                        View project <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-40 border border-white/10 text-xs font-medium cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-xs text-white/65">
                Page <strong className="text-white">{page}</strong> of{" "}
                <strong className="text-white">{totalPages}</strong>
              </span>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-40 border border-white/10 text-xs font-medium cursor-pointer"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </MarketplaceLayout>
  );
}