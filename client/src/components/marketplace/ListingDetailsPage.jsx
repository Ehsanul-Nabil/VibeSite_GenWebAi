// import React, { useEffect, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import {
//   ArrowRightIcon,
//   CheckCircle2Icon,
//   ChevronRightIcon,
//   Code2Icon,
//   ExternalLinkIcon,
//   FileCodeIcon,
//   GitCompareIcon,
//   HeartIcon,
//   LayersIcon,
//   Loader2Icon,
//   ShieldCheckIcon,
//   SparklesIcon,
// } from "lucide-react";
// import toast from "react-hot-toast";
// import api from "../../api/api";
// import { useAppContext } from "../../context/AppContext";
// import ListingCard from "./ListingCard";

// const SPEC_TABS = [
//   "Features",
//   "Technical specification",
//   "Server requirements",
//   "Deployment",
// ];

// const ListingDetailPage = () => {
//   const { id } = useParams();
//   const navigate = useNavigate();
//   const {
//     user,
//     listings = [],
//     loadMarketplaceListings,
//     buyOrCloneListing,
//     savedListingIds = [],
//     toggleSaveListing,
//   } = useAppContext() || {};

//   const [listing, setListing] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [activeSpecTab, setActiveSpecTab] = useState("Features");
//   const [selectedFile, setSelectedFile] = useState("");
//   const [processing, setProcessing] = useState(false);

//   useEffect(() => {
//     window.scrollTo(0, 0);
//     let active = true;
//     setLoading(true);
//     api
//       .get(`/api/marketplace/listings/${id}`)
//       .then(({ data }) => {
//         if (!active) return;
//         setListing(data);
//         const fileKeys = Object.keys(data.files || {});
//         if (fileKeys.length > 0) {
//           setSelectedFile(
//             fileKeys.includes("/App.js") ? "/App.js" : fileKeys[0]
//           );
//         }
//       })
//       .catch(() => {
//         toast.error("Project not found");
//         navigate("/marketplace");
//       })
//       .finally(() => {
//         if (active) setLoading(false);
//       });

//     if (listings.length === 0) {
//       loadMarketplaceListings?.();
//     }

//     return () => {
//       active = false;
//     };
//   }, [id, navigate, listings.length, loadMarketplaceListings]);

//   const handleAcquire = async () => {
//     if (!listing) return;
//     setProcessing(true);
//     try {
//       await buyOrCloneListing?.(listing._id);
//     } finally {
//       setProcessing(false);
//     }
//   };

//   if (loading || !listing) {
//     return (
//       <div className="min-h-screen bg-[#060913] flex items-center justify-center">
//         <Loader2Icon size={30} className="animate-spin text-indigo-400" />
//       </div>
//     );
//   }

//   const fileKeys = Object.keys(listing.files || {});
//   const quality = listing.qualityReport || {
//     overallScore: 94,
//     security: 98,
//     codeStructure: 91,
//     docsCompleteness: 90,
//     dependencyHealth: 95,
//     buildDeploy: 96,
//   };
//   const isSaved = savedListingIds.includes(listing._id);
//   const similarListings = listings
//     .filter((item) => item._id !== listing._id)
//     .slice(0, 4);

//   return (
//     <div className="min-h-screen bg-[#060913] text-slate-100">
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
//                 Browse software
//               </button>
//               <button
//                 onClick={() => navigate("/dashboard")}
//                 className="hover:text-white cursor-pointer"
//               >
//                 Vibe Studio
//               </button>
//               <button
//                 onClick={() => navigate("/pricing")}
//                 className="hover:text-white cursor-pointer"
//               >
//                 Pricing
//               </button>
//             </nav>
//           </div>

//           <div className="flex items-center gap-4">
//             <button
//               onClick={() => navigate("/marketplace")}
//               className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
//             >
//               <HeartIcon size={15} className="text-rose-400" />
//               <span>{savedListingIds.length}</span>
//             </button>
//             <button
//               onClick={() => navigate("/dashboard")}
//               className="px-4 py-1.5 rounded-full border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
//             >
//               My account
//             </button>
//           </div>
//         </div>
//       </header>

//       <main className="max-w-7xl mx-auto px-6 py-8">
//         {/* Breadcrumb */}
//         <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-4">
//           <button
//             onClick={() => navigate("/marketplace")}
//             className="hover:text-white cursor-pointer"
//           >
//             Catalogue
//           </button>
//           <ChevronRightIcon size={13} />
//           <span>{listing.category}</span>
//           <ChevronRightIcon size={13} />
//           <span className="text-slate-200 font-medium">{listing.title}</span>
//         </div>

//         {/* Title Header */}
//         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
//           <div>
//             <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
//               {listing.category}
//             </div>
//             <div className="flex flex-wrap items-center gap-3 mt-1">
//               <h1 className="text-2xl md:text-3xl font-extrabold text-white">
//                 {listing.title}
//               </h1>
//               <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-[11px] font-semibold text-indigo-300">
//                 Source code included
//               </span>
//             </div>
//             <p className="mt-1.5 text-sm text-slate-400">{listing.tagline}</p>

//             <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-400">
//               <span>
//                 Built by{" "}
//                 <strong className="text-slate-200">{listing.sellerName}</strong>
//               </span>
//               <span>·</span>
//               <span>{listing.linesOfCode || 420} lines of code</span>
//               <span>·</span>
//               <span>{fileKeys.length} source files</span>
//             </div>
//           </div>

//           <div className="flex flex-wrap items-center gap-2">
//             {(listing.techTags || []).map((tag) => (
//               <span
//                 key={tag}
//                 className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-medium text-slate-300"
//               >
//                 {tag}
//               </span>
//             ))}
//           </div>
//         </div>

//         {/* 2-Column Main Layout: Left Details + Right Sticky Purchase Card */}
//         <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
//           {/* LEFT COLUMN (2/3 width) */}
//           <div className="lg:col-span-2 space-y-8">
//             {/* Interactive Code & File Preview Box */}
//             <div className="rounded-2xl border border-slate-800 bg-[#0b101d] overflow-hidden shadow-xl">
//               <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
//                 <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
//                   <Code2Icon size={15} />
//                   <span>SOURCE ARCHITECTURE PREVIEW</span>
//                 </div>
//                 <span className="text-[11px] text-slate-400">
//                   {selectedFile}
//                 </span>
//               </div>

//               {/* File Switcher Tabs */}
//               <div className="px-4 py-2 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto bg-[#080c17]">
//                 {fileKeys.map((file) => (
//                   <button
//                     key={file}
//                     onClick={() => setSelectedFile(file)}
//                     className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap cursor-pointer ${
//                       selectedFile === file
//                         ? "bg-indigo-600/25 border border-indigo-500/40 text-indigo-200"
//                         : "text-slate-400 hover:text-white"
//                     }`}
//                   >
//                     <FileCodeIcon size={12} />
//                     <span>{file}</span>
//                   </button>
//                 ))}
//               </div>

//               {/* Code Preview Window */}
//               <pre className="p-4 text-xs font-mono text-slate-300 overflow-x-auto max-h-80 leading-relaxed bg-[#060913]">
//                 <code>
//                   {listing.files?.[selectedFile] ||
//                     "// Clone project into VibeSite Studio to inspect full source"}
//                 </code>
//               </pre>
//             </div>

//             {/* About This Software */}
//             <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
//               <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
//                 ABOUT THIS SOFTWARE
//               </div>
//               <h2 className="mt-1 text-xl font-bold text-white">
//                 About {listing.title}
//               </h2>
//               <p className="mt-3 text-xs md:text-sm text-slate-300 leading-relaxed">
//                 {listing.description}
//               </p>

//               <div className="mt-5 flex flex-wrap gap-2">
//                 <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
//                   Category: <strong className="text-white">{listing.category}</strong>
//                 </span>
//                 <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
//                   Stack: <strong className="text-white">{listing.techSpecs?.stack || "React · Tailwind CSS"}</strong>
//                 </span>
//                 <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
//                   License: <strong className="text-white">Full source included</strong>
//                 </span>
//               </div>
//             </div>

//             {/* Numbered Differentiators ("What makes it better") */}
//             <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
//               <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
//                 WHY {listing.title.toUpperCase()}
//               </div>
//               <h2 className="mt-1 text-xl font-bold text-white">
//                 What makes it better than starting from scratch
//               </h2>

//               <div className="mt-5 divide-y divide-slate-800/80">
//                 {(listing.highlights || []).map((item, idx) => (
//                   <div key={idx} className="py-4 first:pt-0 last:pb-0 flex gap-4">
//                     <span className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-center shrink-0">
//                       0{idx + 1}
//                     </span>
//                     <div>
//                       <h3 className="text-sm font-bold text-white">
//                         {item.title}
//                       </h3>
//                       <p className="mt-1 text-xs text-slate-400 leading-relaxed">
//                         {item.description}
//                       </p>
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             </div>

//             {/* Tabbed Technical Specifications & Features */}
//             <div>
//               <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl border border-slate-800 bg-[#0b101d]">
//                 {SPEC_TABS.map((tab) => (
//                   <button
//                     key={tab}
//                     onClick={() => setActiveSpecTab(tab)}
//                     className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
//                       activeSpecTab === tab
//                         ? "bg-indigo-600 text-white shadow"
//                         : "text-slate-400 hover:text-white"
//                     }`}
//                   >
//                     {tab}
//                   </button>
//                 ))}
//               </div>

//               {activeSpecTab === "Features" && (
//                 <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
//                   {(listing.features || []).map((feat, idx) => (
//                     <div
//                       key={idx}
//                       className="rounded-2xl border border-slate-800 bg-[#0b101d] p-4"
//                     >
//                       <div className="flex items-center gap-2 text-xs font-bold text-white mb-2.5">
//                         <LayersIcon size={14} className="text-indigo-400" />
//                         <span>{feat.title}</span>
//                       </div>
//                       <ul className="space-y-1.5 text-[11px] text-slate-400">
//                         {(feat.bullets || []).map((b, i) => (
//                           <li key={i} className="flex items-start gap-1.5">
//                             <span className="text-indigo-400 mt-0.5">•</span>
//                             <span>{b}</span>
//                           </li>
//                         ))}
//                       </ul>
//                     </div>
//                   ))}
//                 </div>
//               )}

//               {activeSpecTab !== "Features" && (
//                 <div className="mt-4 rounded-2xl border border-slate-800 bg-[#0b101d] p-6 text-xs text-slate-300 space-y-2">
//                   <p>
//                     <strong className="text-white">Architecture Stack:</strong>{" "}
//                     {listing.techSpecs?.stack || "React 18, Tailwind CSS, Vite"}
//                   </p>
//                   <p>
//                     <strong className="text-white">Server Requirements:</strong>{" "}
//                     {listing.techSpecs?.serverRequirements ||
//                       "Client-side SPA — runs directly inside VibeSite Sandpack or any static CDN."}
//                   </p>
//                   <p>
//                     <strong className="text-white">Deployment:</strong>{" "}
//                     {listing.techSpecs?.deployment ||
//                       "Instant edit in VibeSite Studio or 1-click export."}
//                   </p>
//                 </div>
//               )}
//             </div>

//             {/* Quality Report (94/100 Automated Audit Score) */}
//             <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
//               <div className="flex items-center justify-between">
//                 <h2 className="text-lg font-bold text-white">Quality report</h2>
//                 <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
//                   Automated &amp; verified
//                 </span>
//               </div>

//               <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
//                 <div>
//                   <div className="flex items-baseline gap-1">
//                     <span className="text-4xl font-extrabold text-indigo-400">
//                       {quality.overallScore}
//                     </span>
//                     <span className="text-sm text-slate-500">/ 100</span>
//                   </div>
//                   <p className="text-xs font-semibold text-slate-300 mt-1">
//                     Automated audit score
//                   </p>
//                   <span className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
//                     <ShieldCheckIcon size={13} />
//                     Approved for VibeSite Studio
//                   </span>
//                 </div>

//                 <div className="md:col-span-2 space-y-2.5 text-xs">
//                   {[
//                     ["Security", quality.security],
//                     ["Code structure", quality.codeStructure],
//                     ["Docs & completeness", quality.docsCompleteness],
//                     ["Dependency health", quality.dependencyHealth],
//                     ["Build & deploy", quality.buildDeploy],
//                   ].map(([label, score]) => (
//                     <div key={label} className="flex items-center gap-3">
//                       <span className="w-36 text-slate-400">{label}</span>
//                       <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
//                         <div
//                           className="h-full bg-indigo-500 rounded-full"
//                           style={{ width: `${score}%` }}
//                         />
//                       </div>
//                       <span className="w-8 text-right font-mono text-slate-300">
//                         {score}
//                       </span>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             </div>

//             {/* Versions & Updates */}
//             <div>
//               <h2 className="text-lg font-bold text-white mb-3">
//                 Versions &amp; updates
//               </h2>
//               <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-4 flex items-center justify-between">
//                 <div className="flex items-center gap-3">
//                   <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-xs font-mono font-bold text-indigo-300">
//                     1.0.0
//                   </span>
//                   <div>
//                     <div className="flex items-center gap-2">
//                       <span className="text-xs font-bold text-white">
//                         First release
//                       </span>
//                       <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-[10px] font-semibold text-emerald-300">
//                         Reviewed &amp; audited
//                       </span>
//                     </div>
//                     <p className="text-[11px] text-slate-400 mt-0.5">
//                       Full React + Tailwind codebase ready for instant Studio cloning.
//                     </p>
//                   </div>
//                 </div>
//                 <ExternalLinkIcon size={14} className="text-slate-500" />
//               </div>
//             </div>
//           </div>

//           {/* RIGHT STICKY SIDEBAR (1/3 width) */}
//           <div className="space-y-4 lg:sticky lg:top-24">
//             {/* Purchase / Clone Card */}
//             <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-5 shadow-2xl">
//               <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
//                 <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
//                   <CheckCircle2Icon size={14} />
//                   Verified &amp; audited
//                 </span>
//                 <span className="font-mono text-slate-400">
//                   {quality.overallScore}/100
//                 </span>
//               </div>

//               {listing.isFree && listing.originalPrice > 0 && (
//                 <div className="mt-3 inline-block px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
//                   Free for now · save ${listing.originalPrice}
//                 </div>
//               )}

//               <div className="mt-3 flex items-baseline gap-2">
//                 {listing.isFree ? (
//                   <>
//                     <span className="text-3xl font-extrabold text-emerald-400">
//                       Free
//                     </span>
//                     {listing.originalPrice > 0 && (
//                       <span className="text-sm text-slate-500 line-through">
//                         ${listing.originalPrice}
//                       </span>
//                     )}
//                   </>
//                 ) : (
//                   <>
//                     <span className="text-3xl font-extrabold text-white">
//                       ${listing.price}
//                     </span>
//                     {listing.originalPrice > listing.price && (
//                       <span className="text-sm text-slate-500 line-through">
//                         ${listing.originalPrice}
//                       </span>
//                     )}
//                   </>
//                 )}
//               </div>

//               <ul className="mt-4 space-y-2 text-xs text-slate-300">
//                 <li className="flex items-center gap-2">
//                   <CheckCircle2Icon size={14} className="text-emerald-400" />
//                   <span>Full source code &amp; component tree</span>
//                 </li>
//                 <li className="flex items-center gap-2">
//                   <CheckCircle2Icon size={14} className="text-emerald-400" />
//                   <span>1-click clone to VibeSite Studio</span>
//                 </li>
//                 <li className="flex items-center gap-2">
//                   <CheckCircle2Icon size={14} className="text-emerald-400" />
//                   <span>AI-editable inside your workspace</span>
//                 </li>
//               </ul>

//               <button
//                 onClick={handleAcquire}
//                 disabled={processing}
//                 className="mt-5 w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.35)] cursor-pointer transition-all disabled:opacity-50"
//               >
//                 {processing ? (
//                   <Loader2Icon size={15} className="animate-spin" />
//                 ) : (
//                   <>
//                     <span>
//                       {listing.isFree
//                         ? "Get it free & Open in Studio"
//                         : `Buy & Clone for $${listing.price}`}
//                     </span>
//                     <ArrowRightIcon size={14} />
//                   </>
//                 )}
//               </button>

//               <div className="mt-3 grid grid-cols-2 gap-2">
//                 <button
//                   onClick={() => toggleSaveListing?.(listing._id)}
//                   className="py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
//                 >
//                   <HeartIcon
//                     size={13}
//                     className={isSaved ? "fill-rose-400 text-rose-400" : ""}
//                   />
//                   <span>{isSaved ? "Saved" : "Save"}</span>
//                 </button>
//                 <button
//                   onClick={() => navigate("/marketplace")}
//                   className="py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
//                 >
//                   <GitCompareIcon size={13} />
//                   <span>Browse more</span>
//                 </button>
//               </div>
//             </div>

//             {/* Builder Info Card */}
//             <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-5">
//               <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
//                 THE BUILDER
//               </div>
//               <div className="mt-3 flex items-center gap-3">
//                 <div className="w-10 h-10 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-sm font-bold text-indigo-300">
//                   {(listing.sellerName || "V")[0].toUpperCase()}
//                 </div>
//                 <div>
//                   <p className="text-sm font-bold text-white">
//                     {listing.sellerName}
//                   </p>
//                   <p className="text-[11px] text-slate-400">
//                     VibeSite Creator · {listing.downloadsCount || 0} clones
//                   </p>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Similar Products Section */}
//         {similarListings.length > 0 && (
//           <section className="mt-14 pt-10 border-t border-slate-800/80">
//             <h2 className="text-lg font-bold text-white mb-5">
//               Similar products
//             </h2>
//             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
//               {similarListings.map((item, idx) => (
//                 <ListingCard
//                   key={item._id}
//                   item={item}
//                   index={idx}
//                   isOwner={Boolean(
//                     (user?._id || user?.id) &&
//                       item.sellerId === (user?._id || user?.id)
//                   )}
//                   isSaved={savedListingIds.includes(item._id)}
//                   onToggleSave={toggleSaveListing}
//                 />
//               ))}
//             </div>
//           </section>
//         )}
//       </main>
//     </div>
//   );
// };

// export default ListingDetailPage;