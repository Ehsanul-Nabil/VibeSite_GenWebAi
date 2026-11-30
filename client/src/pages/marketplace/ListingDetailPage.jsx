// import React, { useEffect, useState } from "react";
// import { useLocation, useNavigate, useParams } from "react-router-dom";
// import {
//   ArrowLeft,
//   Download,
//   ExternalLink,
//   ShoppingBag,
//   Star,
//   Layers,
//   CheckCircle2,
//   Terminal,
//   Globe,
//   Store,
// } from "lucide-react";
// import { useMarketplace } from "../../context/MarketplaceContext";
// import { useAppContext } from "../../context/AppContext";
// import { downloadMarketplaceBundle } from "../../utils/marketplaceDownload";
// import MarketplaceLayout from "../../components/MarketplaceLayout";

// function getListingPriceAmount(listing) {
//   const raw = listing?.priceAmount ?? listing?.price ?? 0;
//   const num = Number(raw);
//   return Number.isFinite(num) && num > 0 ? num : 0;
// }

// function formatListingPrice(listing) {
//   const amount = getListingPriceAmount(listing);
//   if (amount <= 0) {
//     return "Free";
//   }
//   const currency = listing?.currency || "USD";
//   const prefix = currency === "USD" ? "$" : `${currency} `;
//   return `${prefix}${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
// }

// function getGalleryImages(listing) {
//   const urls = [];
//   if (listing?.thumbnailUrl && String(listing.thumbnailUrl).trim()) {
//     urls.push({
//       url: String(listing.thumbnailUrl).trim(),
//       caption: listing.title || "Preview",
//     });
//   }
//   if (Array.isArray(listing?.screenshots)) {
//     for (const shot of listing.screenshots) {
//       const url =
//         typeof shot === "string" ? shot.trim() : String(shot?.url || "").trim();
//       if (url && !urls.some((entry) => entry.url === url)) {
//         urls.push({
//           url,
//           caption:
//             typeof shot === "object" && shot?.caption ? shot.caption : "",
//         });
//       }
//     }
//   }
//   return urls;
// }

// export default function ListingDetailPage() {
//   const { idOrSlug } = useParams();
//   const location = useLocation();
//   const navigate = useNavigate();
//   const { user } = useAppContext();
//   const {
//     currentListing,
//     loading,
//     error,
//     fetchListingByIdOrSlug,
//     submitReview,
//     getDownloadUrl,
//     openInStudio,
//   } = useMarketplace();

//   const [actionMsg, setActionMsg] = useState(null);
//   const [actionErr, setActionErr] = useState(null);
//   const [busyAction, setBusyAction] = useState(false);
//   const [brokenGallery, setBrokenGallery] = useState({});

//   const [rating, setRating] = useState(5);
//   const [comment, setComment] = useState("");

//   useEffect(() => {
//     if (!idOrSlug) return;
//     setActionErr(null);
//     setBrokenGallery({});
//     fetchListingByIdOrSlug(idOrSlug)
//       .then(() => {
//         if (location.state?.checkoutSuccess) {
//           setActionMsg(
//             location.state?.licenceKey
//               ? `Purchase complete! Licence key: ${location.state.licenceKey}`
//               : location.state?.isFree
//               ? "Project claimed! Open in Studio and Download Bundle are now unlocked."
//               : "Project purchased! Open in Studio and Download Bundle are now unlocked."
//           );
//         }
//       })
//       .catch(() => {});
//   }, [idOrSlug, fetchListingByIdOrSlug, location.state]);

//   const listing = currentListing?.listing || currentListing;
//   const reviews = currentListing?.reviews || listing?.reviews || [];
//   const access = currentListing?.access || null;
//   const activeVersion =
//     (listing?.activeVersionId && typeof listing.activeVersionId === "object"
//       ? listing.activeVersionId
//       : null) ||
//     currentListing?.activeVersion ||
//     listing?.latestVersion ||
//     null;

//   const listingId = listing?._id || idOrSlug;
//   const priceAmount = getListingPriceAmount(listing);
//   const isFree = priceAmount <= 0 && listing?.pricingType !== "paid";
//   const demoPreviewUrl =
//     listing?.demoUrl?.trim() ||
//     listing?.previewUrl?.trim() ||
//     listing?.liveUrl?.trim() ||
//     "";

//   const currentUserId = String(user?._id || user?.id || "").trim();
//   const listingSellerId = String(
//     listing?.sellerId?._id || listing?.sellerId || ""
//   ).trim();

//   const isOwner = Boolean(
//     access?.isOwner ||
//       listing?.isOwner ||
//       (currentUserId && listingSellerId && currentUserId === listingSellerId)
//   );

//   const hasPurchased = Boolean(
//     access?.hasPurchased ||
//       access?.purchased ||
//       access?.owned ||
//       listing?.hasPurchased ||
//       listing?.isPurchased
//   );

//   const hasAccess = Boolean(isOwner || hasPurchased);

//   const ratingValue = Number(listing?.ratingAvg ?? listing?.averageRating ?? 0);
//   const reviewTotal =
//     listing?.ratingCount ?? listing?.reviewCount ?? reviews.length;
//   const gallery = getGalleryImages(listing);
//   const stackItems = Array.from(
//     new Set([
//       ...(Array.isArray(listing?.builtWith) ? listing.builtWith : []),
//       ...(Array.isArray(listing?.techStack) ? listing.techStack : []),
//       ...(Array.isArray(listing?.tags) ? listing.tags : []),
//     ])
//   );
//   const setupCommands = Array.isArray(listing?.setupCommands)
//     ? listing.setupCommands.filter(Boolean)
//     : [];

//   const notify = (msg, isError = false) => {
//     if (isError) {
//       setActionErr(msg);
//       setActionMsg(null);
//     } else {
//       setActionMsg(msg);
//       setActionErr(null);
//     }
//   };

//   const handleWebsitePreview = () => {
//     const previewSlugOrId = listing?.slug || listing?._id || idOrSlug;
//     if (!previewSlugOrId) {
//       notify("Unable to open preview for this listing.", true);
//       return;
//     }

//     const query = demoPreviewUrl
//       ? `?demoUrl=${encodeURIComponent(demoPreviewUrl)}`
//       : "";
//     const previewUrl = `${window.location.origin}/marketplace/preview/${encodeURIComponent(
//       previewSlugOrId
//     )}${query}`;

//     window.open(previewUrl, "_blank", "noopener,noreferrer");
//   };

//   const handleGoToCheckout = () => {
//     if (!user) {
//       notify("Please sign in first to claim or purchase this project.", true);
//       return;
//     }
//     if (isOwner) {
//       notify("You are the seller of this project.");
//       return;
//     }
//     if (hasPurchased) {
//       notify(
//         isFree
//           ? "You already claimed this project."
//           : "You already bought this project."
//       );
//       return;
//     }
//     setActionErr(null);
//     navigate(`/marketplace/checkout/${encodeURIComponent(listingId)}`);
//   };

//   const handleDownload = async () => {
//     if (!user) {
//       notify("Please sign in to download this project bundle.", true);
//       return;
//     }
//     if (!hasAccess) {
//       notify(
//         "Please claim or buy this project first to download the bundle.",
//         true
//       );
//       navigate(`/marketplace/checkout/${encodeURIComponent(listingId)}`);
//       return;
//     }
//     setBusyAction(true);
//     try {
//       const result = await downloadMarketplaceBundle({
//         listingId,
//         listing,
//         activeVersion,
//         getDownloadUrl,
//       });

//       if (result?.redirected) {
//         notify("Download started.");
//       } else {
//         notify(`Downloaded ${result?.fileName || "bundle.zip"}.`);
//       }
//     } catch (err) {
//       notify(err.message, true);
//     } finally {
//       setBusyAction(false);
//     }
//   };

//   const handleOpenInStudio = async () => {
//     if (!user) {
//       notify("Please sign in to open this project in Studio.", true);
//       return;
//     }
//     if (!hasAccess) {
//       notify(
//         "Please claim or buy this project first to open it in Studio.",
//         true
//       );
//       navigate(`/marketplace/checkout/${encodeURIComponent(listingId)}`);
//       return;
//     }
//     setBusyAction(true);
//     try {
//       const res = await openInStudio(listingId);
//       const projectId =
//         res?.project?._id ||
//         res?.projectId ||
//         res?.studioProjectId ||
//         res?.id;
//       if (projectId) {
//         navigate(`/project/${projectId}`);
//       } else if (res?.redirectUrl) {
//         navigate(res.redirectUrl);
//       } else {
//         notify("Imported into VibeSite Studio.", false);
//       }
//     } catch (err) {
//       notify(err.message, true);
//     } finally {
//       setBusyAction(false);
//     }
//   };

//   const handleReviewSubmit = async (e) => {
//     e.preventDefault();
//     if (!user) {
//       notify("Please sign in to submit a review.", true);
//       return;
//     }
//     setBusyAction(true);
//     try {
//       await submitReview(listingId, {
//         rating: Number(rating),
//         comment: comment.trim(),
//       });
//       setComment("");
//       notify("Review saved.");
//       await fetchListingByIdOrSlug(idOrSlug);
//     } catch (err) {
//       notify(err.message, true);
//     } finally {
//       setBusyAction(false);
//     }
//   };

//   return (
//     <MarketplaceLayout
//       page="listing-detail"
//       listingSlug={listing?.slug || idOrSlug || ""}
//       listingTitle={listing?.title || ""}
//     >
//       <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
//         <div className="max-w-5xl mx-auto space-y-8">
//           <button
//             type="button"
//             onClick={() => navigate("/marketplace")}
//             className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
//           >
//             <ArrowLeft className="w-4 h-4" /> Back to Marketplace
//           </button>

//           {loading && !listing && (
//             <div className="h-64 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
//           )}

//           {error && !listing && (
//             <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
//               {error}
//             </div>
//           )}

//           {listing && (
//             <>
//               <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
//                 <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
//                   <div className="space-y-3">
//                     <div className="flex flex-wrap items-center gap-2">
//                       {listing.category && (
//                         <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-white/80 font-medium capitalize">
//                           {listing.category}
//                         </span>
//                       )}
//                       <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 font-medium">
//                         {listing.detectedFramework || "Template"}
//                       </span>
//                       {activeVersion?.version && (
//                         <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-white/70">
//                           v{activeVersion.version}
//                         </span>
//                       )}
//                       <span className="text-xs text-white/50 flex items-center gap-1">
//                         <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
//                         {ratingValue.toFixed(1)} ({reviewTotal} reviews)
//                       </span>
//                     </div>

//                     <h1 className="text-3xl font-bold">{listing.title}</h1>
//                     {listing.shortSummary && (
//                       <p className="text-sm font-medium text-indigo-200/90">
//                         {listing.shortSummary}
//                       </p>
//                     )}
//                     <p className="text-white/70 max-w-2xl">
//                       {listing.description || listing.shortSummary}
//                     </p>
//                     <div className="flex flex-wrap items-center gap-4 text-xs text-white/50">
//                       {listing.sellerName && <span>By {listing.sellerName}</span>}
//                       <span>{listing.salesCount ?? 0} sales</span>
//                       {listing.licenceType && (
//                         <span className="capitalize">
//                           Licence: {listing.licenceType}
//                         </span>
//                       )}
//                     </div>
//                   </div>

//                   <div className="p-5 rounded-xl bg-white/[0.04] border border-white/10 min-w-[250px] space-y-3">
//                     <div className="text-2xl font-bold">
//                       {formatListingPrice(listing)}
//                     </div>

//                     <button
//                       type="button"
//                       onClick={handleWebsitePreview}
//                       className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-sm font-medium text-indigo-200 cursor-pointer"
//                     >
//                       <Globe className="w-4 h-4 text-indigo-400" />
//                       <span>Website Preview</span>
//                     </button>

//                     {isOwner ? (
//                       <>
//                         <div
//                           className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 text-sm font-semibold"
//                           role="status"
//                         >
//                           <Store className="w-4 h-4 shrink-0" />
//                           <span>Your Listing (Seller)</span>
//                         </div>

//                         <button
//                           type="button"
//                           onClick={() => navigate("/marketplace/seller")}
//                           className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-white/80 cursor-pointer"
//                         >
//                           Manage in Seller Dashboard
//                         </button>

//                         <button
//                           type="button"
//                           disabled={busyAction}
//                           onClick={handleOpenInStudio}
//                           className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-50 text-sm font-semibold cursor-pointer"
//                         >
//                           <ExternalLink className="w-4 h-4" /> Open in Studio
//                         </button>

//                         <button
//                           type="button"
//                           disabled={busyAction}
//                           onClick={handleDownload}
//                           className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-sm font-medium cursor-pointer"
//                         >
//                           <Download className="w-4 h-4" /> Download Bundle
//                         </button>
//                       </>
//                     ) : hasPurchased ? (
//                       <>
//                         <div
//                           className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-sm font-semibold"
//                           role="status"
//                         >
//                           <CheckCircle2 className="w-4 h-4 shrink-0" />
//                           <span>
//                             {isFree
//                               ? "You Already Claimed This Project"
//                               : "You Already Bought This Project"}
//                           </span>
//                         </div>

//                         {access?.licenceKey && (
//                           <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-white/65 break-all">
//                             Licence Key: {access.licenceKey}
//                           </div>
//                         )}

//                         <button
//                           type="button"
//                           disabled={busyAction}
//                           onClick={handleOpenInStudio}
//                           className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-50 text-sm font-semibold cursor-pointer"
//                         >
//                           <ExternalLink className="w-4 h-4" /> Open in Studio
//                         </button>

//                         <button
//                           type="button"
//                           disabled={busyAction}
//                           onClick={handleDownload}
//                           className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-sm font-medium cursor-pointer"
//                         >
//                           <Download className="w-4 h-4" /> Download Bundle
//                         </button>
//                       </>
//                     ) : (
//                       <>
//                         <button
//                           type="button"
//                           disabled={busyAction}
//                           onClick={handleGoToCheckout}
//                           className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
//                         >
//                           <ShoppingBag className="w-4 h-4" />
//                           {isFree ? "Claim Project" : "Buy Project"}
//                         </button>

//                         <p className="text-[11px] text-white/45 leading-relaxed">
//                           {isFree
//                             ? "Claim this project to unlock Open in Studio and Download Bundle."
//                             : "Complete purchase to unlock Open in Studio and Download Bundle."}
//                         </p>
//                       </>
//                     )}
//                   </div>
//                 </div>

//                 {actionMsg && (
//                   <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
//                     <CheckCircle2 className="w-4 h-4 shrink-0" />
//                     <span>{actionMsg}</span>
//                   </div>
//                 )}

//                 {actionErr && (
//                   <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
//                     {actionErr}
//                   </div>
//                 )}

//                 {gallery.length > 0 && (
//                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10">
//                     {gallery.map((img, idx) => {
//                       const key = `${img.url}-${idx}`;
//                       if (brokenGallery[key]) return null;
//                       return (
//                         <figure
//                           key={key}
//                           className="rounded-xl overflow-hidden bg-black/40 border border-white/10"
//                         >
//                           <img
//                             src={img.url}
//                             alt={
//                               img.caption || `${listing.title} preview ${idx + 1}`
//                             }
//                             onError={() =>
//                               setBrokenGallery((prev) => ({
//                                 ...prev,
//                                 [key]: true,
//                               }))
//                             }
//                             className="w-full h-48 object-cover"
//                           />
//                           {img.caption && (
//                             <figcaption className="px-3 py-2 text-xs text-white/60">
//                               {img.caption}
//                             </figcaption>
//                           )}
//                         </figure>
//                       );
//                     })}
//                   </div>
//                 )}

//                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
//                   <div>
//                     <h2 className="text-sm font-semibold text-white/80 flex items-center gap-2 mb-2">
//                       <Layers className="w-4 h-4 text-indigo-400" /> Tech Stack &
//                       Tools
//                     </h2>
//                     <div className="flex flex-wrap gap-2">
//                       {stackItems.length > 0 ? (
//                         stackItems.map((tech) => (
//                           <span
//                             key={tech}
//                             className="text-xs px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-white/75"
//                           >
//                             {tech}
//                           </span>
//                         ))
//                       ) : (
//                         <span className="text-xs text-white/40">
//                           Standard stack
//                         </span>
//                       )}
//                     </div>
//                   </div>

//                   <div>
//                     <h2 className="text-sm font-semibold text-white/80 mb-2">
//                       Key Features
//                     </h2>
//                     <ul className="space-y-1.5 text-sm text-white/65 list-disc list-inside">
//                       {(listing.features || []).length > 0 ? (
//                         listing.features.map((feat, i) => (
//                           <li key={i}>{feat}</li>
//                         ))
//                       ) : (
//                         <li>
//                           Ready-to-run project bundle compatible with VibeSite
//                           Studio
//                         </li>
//                       )}
//                     </ul>
//                   </div>
//                 </div>

//                 {setupCommands.length > 0 && (
//                   <div className="pt-4 border-t border-white/10 space-y-2">
//                     <h2 className="text-sm font-semibold text-white/80 flex items-center gap-2">
//                       <Terminal className="w-4 h-4 text-emerald-400" /> Quick Setup
//                       Commands
//                     </h2>
//                     <pre className="p-4 rounded-xl bg-black/50 border border-white/10 text-xs text-emerald-200 font-mono overflow-x-auto">
//                       {setupCommands.join("\n")}
//                     </pre>
//                   </div>
//                 )}
//               </div>

//               <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
//                 <h2 className="text-xl font-bold">Reviews</h2>

//                 <form onSubmit={handleReviewSubmit} className="space-y-4">
//                   <div className="flex flex-col sm:flex-row gap-4">
//                     <select
//                       value={rating}
//                       onChange={(e) => setRating(e.target.value)}
//                       className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
//                     >
//                       {[5, 4, 3, 2, 1].map((n) => (
//                         <option key={n} value={n} className="bg-[#0b0b0f]">
//                           {n} Stars
//                         </option>
//                       ))}
//                     </select>
//                     <input
//                       type="text"
//                       value={comment}
//                       onChange={(e) => setComment(e.target.value)}
//                       placeholder="Share your experience with this project..."
//                       className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//                     />
//                     <button
//                       type="submit"
//                       disabled={busyAction}
//                       className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
//                     >
//                       Post Review
//                     </button>
//                   </div>
//                 </form>

//                 <div className="space-y-3">
//                   {reviews.length === 0 ? (
//                     <p className="text-sm text-white/50">No reviews yet.</p>
//                   ) : (
//                     reviews.map((rev, idx) => (
//                       <div
//                         key={rev._id || idx}
//                         className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-1"
//                       >
//                         <div className="flex items-center justify-between text-xs text-white/60">
//                           <span className="font-medium text-white/85">
//                             {rev.reviewerName || rev.userName || "Verified Buyer"}
//                           </span>
//                           <span>★ {rev.rating}/5</span>
//                         </div>
//                         {rev.comment && (
//                           <p className="text-sm text-white/75">{rev.comment}</p>
//                         )}
//                       </div>
//                     ))
//                   )}
//                 </div>
//               </div>
//             </>
//           )}
//         </div>
//       </div>
//     </MarketplaceLayout>
//   );
// }


import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  ShoppingBag,
  Star,
  Layers,
  CheckCircle2,
  Terminal,
  Globe,
  Store,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useAppContext } from "../../context/AppContext";
import { downloadMarketplaceBundle } from "../../utils/marketplaceDownload";
import MarketplaceLayout from "../../components/MarketplaceLayout";
import { ScreenshotGallery } from "../../components/listing-details";

function getListingPriceAmount(listing) {
  const raw = listing?.priceAmount ?? listing?.price ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function formatListingPrice(listing) {
  const amount = getListingPriceAmount(listing);
  if (amount <= 0) {
    return "Free";
  }
  const currency = listing?.currency || "USD";
  const prefix = currency === "USD" ? "$" : `${currency} `;
  return `${prefix}${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
}

function getGalleryImages(listing) {
  const urls = [];
  if (listing?.thumbnailUrl && String(listing.thumbnailUrl).trim()) {
    urls.push({
      url: String(listing.thumbnailUrl).trim(),
      caption: listing.title ? `${listing.title} — Overview` : "Preview",
    });
  }
  if (Array.isArray(listing?.screenshots)) {
    for (const shot of listing.screenshots) {
      const url =
        typeof shot === "string" ? shot.trim() : String(shot?.url || "").trim();
      if (url && !urls.some((entry) => entry.url === url)) {
        urls.push({
          url,
          caption:
            typeof shot === "object" && shot?.caption ? shot.caption : "",
        });
      }
    }
  }
  return urls;
}

export default function ListingDetailPage() {
  const { idOrSlug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAppContext();
  const {
    currentListing,
    loading,
    error,
    fetchListingByIdOrSlug,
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
    setActionErr(null);
    fetchListingByIdOrSlug(idOrSlug)
      .then(() => {
        if (location.state?.checkoutSuccess) {
          setActionMsg(
            location.state?.licenceKey
              ? `Purchase complete! Licence key: ${location.state.licenceKey}`
              : location.state?.isFree
              ? "Project claimed! Open in Studio and Download Bundle are now unlocked."
              : "Project purchased! Open in Studio and Download Bundle are now unlocked."
          );
        }
      })
      .catch(() => {});
  }, [idOrSlug, fetchListingByIdOrSlug, location.state]);

  const listing = currentListing?.listing || currentListing;
  const reviews = currentListing?.reviews || listing?.reviews || [];
  const access = currentListing?.access || null;
  const activeVersion =
    (listing?.activeVersionId && typeof listing.activeVersionId === "object"
      ? listing.activeVersionId
      : null) ||
    currentListing?.activeVersion ||
    listing?.latestVersion ||
    null;

  const listingId = listing?._id || idOrSlug;
  const priceAmount = getListingPriceAmount(listing);
  const isFree = priceAmount <= 0 && listing?.pricingType !== "paid";
  const demoPreviewUrl =
    listing?.demoUrl?.trim() ||
    listing?.previewUrl?.trim() ||
    listing?.liveUrl?.trim() ||
    "";

  const currentUserId = String(user?._id || user?.id || "").trim();
  const listingSellerId = String(
    listing?.sellerId?._id || listing?.sellerId || ""
  ).trim();

  const isOwner = Boolean(
    access?.isOwner ||
      listing?.isOwner ||
      (currentUserId && listingSellerId && currentUserId === listingSellerId)
  );

  const hasPurchased = Boolean(
    access?.hasPurchased ||
      access?.purchased ||
      access?.owned ||
      listing?.hasPurchased ||
      listing?.isPurchased
  );

  const hasAccess = Boolean(isOwner || hasPurchased);

  const ratingValue = Number(listing?.ratingAvg ?? listing?.averageRating ?? 0);
  const reviewTotal =
    listing?.ratingCount ?? listing?.reviewCount ?? reviews.length;
  const gallery = getGalleryImages(listing);
  const stackItems = Array.from(
    new Set([
      ...(Array.isArray(listing?.builtWith) ? listing.builtWith : []),
      ...(Array.isArray(listing?.techStack) ? listing.techStack : []),
      ...(Array.isArray(listing?.tags) ? listing.tags : []),
    ])
  );
  const setupCommands = Array.isArray(listing?.setupCommands)
    ? listing.setupCommands.filter(Boolean)
    : [];

  const notify = (msg, isError = false) => {
    if (isError) {
      setActionErr(msg);
      setActionMsg(null);
    } else {
      setActionMsg(msg);
      setActionErr(null);
    }
  };

  const handleWebsitePreview = () => {
    const previewSlugOrId = listing?.slug || listing?._id || idOrSlug;
    if (!previewSlugOrId) {
      notify("Unable to open preview for this listing.", true);
      return;
    }

    const query = demoPreviewUrl
      ? `?demoUrl=${encodeURIComponent(demoPreviewUrl)}`
      : "";
    const previewUrl = `${window.location.origin}/marketplace/preview/${encodeURIComponent(
      previewSlugOrId
    )}${query}`;

    window.open(previewUrl, "_blank", "noopener,noreferrer");
  };

  const handleGoToCheckout = () => {
    if (!user) {
      notify("Please sign in first to claim or purchase this project.", true);
      return;
    }
    if (isOwner) {
      notify("You are the seller of this project.");
      return;
    }
    if (hasPurchased) {
      notify(
        isFree
          ? "You already claimed this project."
          : "You already bought this project."
      );
      return;
    }
    setActionErr(null);
    navigate(`/marketplace/checkout/${encodeURIComponent(listingId)}`);
  };

  const handleDownload = async () => {
    if (!user) {
      notify("Please sign in to download this project bundle.", true);
      return;
    }
    if (!hasAccess) {
      notify(
        "Please claim or buy this project first to download the bundle.",
        true
      );
      navigate(`/marketplace/checkout/${encodeURIComponent(listingId)}`);
      return;
    }
    setBusyAction(true);
    try {
      const result = await downloadMarketplaceBundle({
        listingId,
        listing,
        activeVersion,
        getDownloadUrl,
      });

      if (result?.redirected) {
        notify("Download started.");
      } else {
        notify(`Downloaded ${result?.fileName || "bundle.zip"}.`);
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
    if (!hasAccess) {
      notify(
        "Please claim or buy this project first to open it in Studio.",
        true
      );
      navigate(`/marketplace/checkout/${encodeURIComponent(listingId)}`);
      return;
    }
    setBusyAction(true);
    try {
      const res = await openInStudio(listingId);
      const projectId =
        res?.project?._id ||
        res?.projectId ||
        res?.studioProjectId ||
        res?.id;
      if (projectId) {
        navigate(`/project/${projectId}`);
      } else if (res?.redirectUrl) {
        navigate(res.redirectUrl);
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
    <MarketplaceLayout
      page="listing-detail"
      listingSlug={listing?.slug || idOrSlug || ""}
      listingTitle={listing?.title || ""}
    >
      <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
        <div className="max-w-5xl mx-auto space-y-8">
          <button
            type="button"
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
              <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {listing.category && (
                        <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-white/80 font-medium capitalize">
                          {listing.category}
                        </span>
                      )}
                      <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 font-medium">
                        {listing.detectedFramework || "Template"}
                      </span>
                      {activeVersion?.version && (
                        <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-white/70">
                          v{activeVersion.version}
                        </span>
                      )}
                      <span className="text-xs text-white/50 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        {ratingValue.toFixed(1)} ({reviewTotal} reviews)
                      </span>
                    </div>

                    <h1 className="text-3xl font-bold">{listing.title}</h1>
                    {listing.shortSummary && (
                      <p className="text-sm font-medium text-indigo-200/90">
                        {listing.shortSummary}
                      </p>
                    )}
                    <p className="text-white/70 max-w-2xl">
                      {listing.description || listing.shortSummary}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-white/50">
                      {listing.sellerName && <span>By {listing.sellerName}</span>}
                      <span>{listing.salesCount ?? 0} sales</span>
                      {listing.licenceType && (
                        <span className="capitalize">
                          Licence: {listing.licenceType}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-5 rounded-xl bg-white/[0.04] border border-white/10 min-w-[250px] space-y-3">
                    <div className="text-2xl font-bold">
                      {formatListingPrice(listing)}
                    </div>

                    <button
                      type="button"
                      onClick={handleWebsitePreview}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-sm font-medium text-indigo-200 cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-indigo-400" />
                      <span>Website Preview</span>
                    </button>

                    {isOwner ? (
                      <>
                        <div
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 text-sm font-semibold"
                          role="status"
                        >
                          <Store className="w-4 h-4 shrink-0" />
                          <span>Your Listing (Seller)</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate("/marketplace/seller")}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-white/80 cursor-pointer"
                        >
                          Manage in Seller Dashboard
                        </button>

                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleOpenInStudio}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" /> Open in Studio
                        </button>

                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleDownload}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-sm font-medium cursor-pointer"
                        >
                          <Download className="w-4 h-4" /> Download Bundle
                        </button>
                      </>
                    ) : hasPurchased ? (
                      <>
                        <div
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-sm font-semibold"
                          role="status"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            {isFree
                              ? "You Already Claimed This Project"
                              : "You Already Bought This Project"}
                          </span>
                        </div>

                        {access?.licenceKey && (
                          <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-white/65 break-all">
                            Licence Key: {access.licenceKey}
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleOpenInStudio}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" /> Open in Studio
                        </button>

                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleDownload}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-sm font-medium cursor-pointer"
                        >
                          <Download className="w-4 h-4" /> Download Bundle
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleGoToCheckout}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          {isFree ? "Claim Project" : "Buy Project"}
                        </button>

                        <p className="text-[11px] text-white/45 leading-relaxed">
                          {isFree
                            ? "Claim this project to unlock Open in Studio and Download Bundle."
                            : "Complete purchase to unlock Open in Studio and Download Bundle."}
                        </p>
                      </>
                    )}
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

                <ScreenshotGallery
                  images={gallery}
                  title={listing.title}
                  subtitle={listing.shortSummary}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
                  <div>
                    <h2 className="text-sm font-semibold text-white/80 flex items-center gap-2 mb-2">
                      <Layers className="w-4 h-4 text-indigo-400" /> Tech Stack &
                      Tools
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {stackItems.length > 0 ? (
                        stackItems.map((tech) => (
                          <span
                            key={tech}
                            className="text-xs px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-white/75"
                          >
                            {tech}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-white/40">
                          Standard stack
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="text-sm font-semibold text-white/80 mb-2">
                      Key Features
                    </h2>
                    <ul className="space-y-1.5 text-sm text-white/65 list-disc list-inside">
                      {(listing.features || []).length > 0 ? (
                        listing.features.map((feat, i) => (
                          <li key={i}>{feat}</li>
                        ))
                      ) : (
                        <li>
                          Ready-to-run project bundle compatible with VibeSite
                          Studio
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                {setupCommands.length > 0 && (
                  <div className="pt-4 border-t border-white/10 space-y-2">
                    <h2 className="text-sm font-semibold text-white/80 flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-emerald-400" /> Quick Setup
                      Commands
                    </h2>
                    <pre className="p-4 rounded-xl bg-black/50 border border-white/10 text-xs text-emerald-200 font-mono overflow-x-auto">
                      {setupCommands.join("\n")}
                    </pre>
                  </div>
                )}
              </div>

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
    </MarketplaceLayout>
  );
}