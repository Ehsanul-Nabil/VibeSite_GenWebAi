// import React, { useEffect, useState } from "react";
// import { useNavigate, useSearchParams } from "react-router-dom";
// import {
//   SearchIcon,
//   SparklesIcon,
//   TagIcon,
//   Loader2Icon,
//   ShoppingBagIcon,
// } from "lucide-react";
// import toast from "react-hot-toast";
// import api from "../../api/api";
// import { useAppContext } from "../../context/AppContext";
// import ListingCard from "./ListingCard";
// import ListingDetailsModal from "./ListingDetailsModal";

// const CATEGORIES = [
//   "ALL",
//   "SAAS & AI TOOLS",
//   "E-COMMERCE & RETAIL",
//   "PRODUCTIVITY & COLLABORATION",
//   "BUSINESS & OPERATIONS",
//   "MEDIA & CONTENT",
//   "PORTFOLIO & PERSONAL",
// ];

// const MarketplaceBrowser = () => {
//   const navigate = useNavigate();
//   const [searchParams, setSearchParams] = useSearchParams();
//   const {
//     user,
//     listings,
//     loadingListings,
//     loadMarketplaceListings,
//     buyOrCloneListing,
//     verifyStripeOrder,
//   } = useAppContext();

//   const [selectedCategory, setSelectedCategory] = useState("ALL");
//   const [searchQuery, setSearchQuery] = useState("");
//   const [freeOnly, setFreeOnly] = useState(false);
//   const [selectedListing, setSelectedListing] = useState(null);
//   const [processingId, setProcessingId] = useState(null);

//   useEffect(() => {
//     const isSuccess = searchParams.get("success") === "true";
//     const sessionId = searchParams.get("session_id");
//     const listingId = searchParams.get("listingId");

//     if (isSuccess && sessionId && listingId && user) {
//       setSearchParams({});
//       verifyStripeOrder({ sessionId, listingId });
//     }
//   }, [searchParams, setSearchParams, user, verifyStripeOrder]);

//   useEffect(() => {
//     const timer = setTimeout(() => {
//       loadMarketplaceListings({
//         category: selectedCategory,
//         search: searchQuery,
//         freeOnly,
//       });
//     }, 250);
//     return () => clearTimeout(timer);
//   }, [selectedCategory, searchQuery, freeOnly, loadMarketplaceListings]);

//   const handleAcquire = async (listing) => {
//     setProcessingId(listing._id);
//     try {
//       await buyOrCloneListing(listing._id);
//     } finally {
//       setProcessingId(null);
//     }
//   };

//   const handleDeleteListing = async (e, listingId) => {
//     e.stopPropagation();
//     try {
//       await api.delete(`/api/marketplace/listings/${listingId}`);
//       toast.success("Listing removed from marketplace");
//       loadMarketplaceListings({
//         category: selectedCategory,
//         search: searchQuery,
//         freeOnly,
//       });
//     } catch (err) {
//       toast.error(err?.response?.data?.error || "Failed to delete listing");
//     }
//   };

//   return (
//     <div className="min-h-screen bg-[#060913] text-slate-100 selection:bg-indigo-500/30">
//       {/* Top Navbar */}
//       <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060913]/90 backdrop-blur-xl">
//         <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
//           <div className="flex items-center gap-8">
//             <button
//               onClick={() => navigate("/")}
//               className="flex items-center gap-2 text-base font-bold text-indigo-400 cursor-pointer"
//             >
//               <SparklesIcon size={18} />
//               <span>VibeSite Studio</span>
//             </button>

//             <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400">
//               <button
//                 onClick={() => navigate("/marketplace")}
//                 className="text-cyan-400 font-semibold cursor-pointer"
//               >
//                 Browse Software
//               </button>
//               <button
//                 onClick={() => navigate("/dashboard")}
//                 className="hover:text-white transition-colors cursor-pointer"
//               >
//                 My Studio
//               </button>
//               <button
//                 onClick={() => navigate("/pricing")}
//                 className="hover:text-white transition-colors cursor-pointer"
//               >
//                 Pricing
//               </button>
//             </nav>
//           </div>

//           <button
//             onClick={() => navigate("/dashboard")}
//             className="px-4 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-xs font-semibold text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] cursor-pointer transition-all"
//           >
//             + Sell Your Website
//           </button>
//         </div>
//       </header>

//       {/* Hero & Search Controls */}
//       <section className="max-w-7xl mx-auto px-6 pt-12 pb-8">
//         <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
//           <div>
//             <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-[11px] font-medium text-indigo-300 mb-3">
//               <ShoppingBagIcon size={12} />
//               <span>VibeSite Marketplace</span>
//             </div>
//             <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
//               Buy &amp; Sell{" "}
//               <span className="bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-500 bg-clip-text text-transparent">
//                 Vibe-Coded Websites
//               </span>
//             </h1>
//             <p className="mt-2 text-sm text-slate-400 max-w-2xl">
//               Clone production-ready React &amp; Tailwind projects created in VibeSite Studio—full source code unlocked and ready to customize immediately.
//             </p>
//           </div>

//           <div className="flex flex-wrap items-center gap-3">
//             <div className="relative w-64">
//               <SearchIcon
//                 size={14}
//                 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
//               />
//               <input
//                 type="text"
//                 value={searchQuery}
//                 onChange={(e) => setSearchQuery(e.target.value)}
//                 placeholder="Search templates, SaaS, React..."
//                 className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-800 bg-slate-900/90 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
//               />
//             </div>

//             <button
//               onClick={() => setFreeOnly(!freeOnly)}
//               className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
//                 freeOnly
//                   ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
//                   : "border-slate-800 bg-slate-900/80 text-slate-400 hover:text-white"
//               }`}
//             >
//               Free Only
//             </button>
//           </div>
//         </div>

//         {/* Category Tabs */}
//         <div className="mt-7 flex items-center gap-2 overflow-x-auto pb-2">
//           {CATEGORIES.map((cat) => (
//             <button
//               key={cat}
//               onClick={() => setSelectedCategory(cat)}
//               className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold tracking-wide whitespace-nowrap transition-all cursor-pointer ${
//                 selectedCategory === cat
//                   ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)]"
//                   : "bg-slate-900/80 text-slate-400 border border-slate-800 hover:border-slate-700 hover:text-slate-200"
//               }`}
//             >
//               {cat}
//             </button>
//           ))}
//         </div>
//       </section>

//       {/* Listings Grid */}
//       <main className="max-w-7xl mx-auto px-6 pb-20">
//         <div className="rounded-3xl border border-emerald-500/20 bg-gradient-to-b from-[#0b1322] to-[#080c17] p-6 md:p-8 shadow-2xl">
//           <div className="flex items-center justify-between mb-6">
//             <div>
//               <h2 className="text-lg font-bold text-white flex items-center gap-2">
//                 <TagIcon size={17} className="text-emerald-400" />
//                 <span>Published Software &amp; Templates</span>
//               </h2>
//               <p className="text-xs text-slate-400 mt-0.5">
//                 Instant 1-click clone into your VibeSite Studio workspace.
//               </p>
//             </div>
//             <span className="text-xs font-mono text-cyan-400">
//               {listings.length} {listings.length === 1 ? "Project" : "Projects"}
//             </span>
//           </div>

//           {loadingListings ? (
//             <div className="py-20 flex justify-center">
//               <Loader2Icon size={28} className="animate-spin text-indigo-400" />
//             </div>
//           ) : listings.length === 0 ? (
//             <div className="py-20 text-center">
//               <p className="text-sm text-slate-400">
//                 No websites listed yet matching your filters.
//               </p>
//               <button
//                 onClick={() => navigate("/dashboard")}
//                 className="mt-4 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
//               >
//                 Publish Your First Website
//               </button>
//             </div>
//           ) : (
//             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
//               {listings.map((item, idx) => {
//                 const userId = user?._id || user?.id;
//                 const isOwner = Boolean(userId && item.sellerId === userId);
//                 const isAlreadyBought = Boolean(
//                   userId && item.buyers?.includes(userId)
//                 );

//                 return (
//                   <ListingCard
//                     key={item._id}
//                     item={item}
//                     index={idx}
//                     isOwner={isOwner}
//                     isAlreadyBought={isAlreadyBought}
//                     isProcessing={processingId === item._id}
//                     onInspect={setSelectedListing}
//                     onAcquire={handleAcquire}
//                     onDelete={handleDeleteListing}
//                   />
//                 );
//               })}
//             </div>
//           )}
//         </div>
//       </main>

//       <ListingDetailsModal
//         listing={selectedListing}
//         onClose={() => setSelectedListing(null)}
//         onAcquire={handleAcquire}
//       />
//     </div>
//   );
// };

// export default MarketplaceBrowser;