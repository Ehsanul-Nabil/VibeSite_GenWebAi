// import React, { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   ArrowLeft,
//   ChevronDown,
//   ChevronUp,
//   PlusCircle,
//   Send,
//   UploadCloud,
//   Sparkles,
//   ShieldCheck,
//   AlertTriangle,
// } from "lucide-react";
// import { useMarketplace } from "../../context/MarketplaceContext";

// function getStudioPermissionBadge(item) {
//   if (!item) {
//     return {
//       label: "VibeSite Studio Permission: Pending Admin Review",
//       tone: "bg-amber-500/15 text-amber-200 border-amber-500/30",
//     };
//   }

//   if (
//     item.studioAccessStatus === "denied" ||
//     item.studioAccessStatus === "revoked" ||
//     item.status === "rejected"
//   ) {
//     return {
//       label: "VibeSite Studio Permission: Denied",
//       tone: "bg-rose-500/15 text-rose-200 border-rose-500/30",
//     };
//   }

//   const granted =
//     typeof item.studioPermissionGranted === "boolean"
//       ? item.studioPermissionGranted
//       : typeof item.moderation?.studioPermissionGranted === "boolean"
//       ? item.moderation.studioPermissionGranted
//       : typeof item.moderation?.studioUploadPermission === "boolean"
//       ? item.moderation.studioUploadPermission
//       : item.status === "approved";

//   if (granted && item.status === "approved") {
//     return {
//       label: "VibeSite Studio Permission: Granted",
//       tone: "bg-emerald-500/15 text-emerald-200 border-emerald-500/30",
//     };
//   }

//   if (granted && item.status !== "approved") {
//     return {
//       label: "VibeSite Studio Permission: Enabled (Awaiting Approval)",
//       tone: "bg-indigo-500/15 text-indigo-200 border-indigo-500/30",
//     };
//   }

//   return {
//     label: "VibeSite Studio Permission: Pending Admin Review",
//     tone: "bg-amber-500/15 text-amber-200 border-amber-500/30",
//   };
// }

// function getSellerReviewDetails(item) {
//   const ai = item?.moderation?.aiReview || item?.aiReview || {};
//   const accuracy =
//     ai.accuracyScore ??
//     (ai.correctionRate !== undefined
//       ? Math.max(0, 100 - Number(ai.correctionRate))
//       : null);
//   const correctionRate =
//     ai.correctionRate ??
//     (accuracy !== null ? Math.max(0, 100 - Number(accuracy)) : null);
//   const suggestions = Array.isArray(ai.suggestions)
//     ? ai.suggestions
//     : Array.isArray(ai.fixes)
//     ? ai.fixes
//     : [];
//   const requiredCorrections = Array.isArray(ai.requiredCorrections)
//     ? ai.requiredCorrections
//     : [];
//   const prioritizedRecommendations = Array.isArray(
//     ai.prioritizedRecommendations
//   )
//     ? ai.prioritizedRecommendations
//     : [];
//   const fullReport =
//     typeof item?.moderation?.fullReport === "string"
//       ? item.moderation.fullReport
//       : typeof ai.report === "string"
//       ? ai.report
//       : "";

//   const permissionBadge = getStudioPermissionBadge(item);

//   return {
//     accuracy,
//     correctionRate,
//     moderationDecision: ai.moderationDecision || null,
//     suggestions,
//     requiredCorrections,
//     prioritizedRecommendations,
//     fullReport,
//     feedback: item?.moderation?.feedback || "",
//     studioPermissionLabel: permissionBadge.label,
//     studioPermissionTone: permissionBadge.tone,
//   };
// }

// function formatListingPrice(item) {
//   const amount = Number(item?.priceAmount ?? item?.price ?? 0);
//   if (item?.pricingType === "free" || amount <= 0) return "Free";
//   const currency = item?.currency || "USD";
//   const prefix = currency === "USD" ? "$" : `${currency} `;
//   return `${prefix}${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
// }

// export default function SellerDashboardPage() {
//   const navigate = useNavigate();
//   const {
//     sellerListings,
//     sellerStats,
//     loading,
//     error,
//     fetchSellerDashboard,
//     updateListing,
//     publishNewVersion,
//   } = useMarketplace();

//   const [statusFilter, setStatusFilter] = useState("");
//   const [versionInputs, setVersionInputs] = useState({});
//   const [changelogInputs, setChangelogInputs] = useState({});
//   const [versionFiles, setVersionFiles] = useState({});
//   const [fileInputKeys, setFileInputKeys] = useState({});
//   const [expandedReportIds, setExpandedReportIds] = useState({});
//   const [busyListingId, setBusyListingId] = useState(null);
//   const [notice, setNotice] = useState(null);

//   useEffect(() => {
//     fetchSellerDashboard(statusFilter).catch(() => {});
//   }, [fetchSellerDashboard, statusFilter]);

//   const toggleReport = (listingId) => {
//     setExpandedReportIds((prev) => ({
//       ...prev,
//       [listingId]: !prev[listingId],
//     }));
//   };

//   const handleResubmit = async (listingId) => {
//     setBusyListingId(listingId);
//     setNotice(null);
//     try {
//       await updateListing(listingId, {
//         status: "pending_approval",
//         submitForApproval: true,
//       });
//       setNotice(
//         "Listing submitted for AI review and queued for Admin VibeSite Studio permission."
//       );
//       await fetchSellerDashboard(statusFilter);
//     } catch (err) {
//       setNotice(err.message);
//     } finally {
//       setBusyListingId(null);
//     }
//   };

//   const handleReleaseVersion = async (listingId) => {
//     const version = (versionInputs[listingId] || "").trim();
//     const changelog = (changelogInputs[listingId] || "").trim();
//     const file = versionFiles[listingId];
//     if (!version) {
//       setNotice("Enter a version number (e.g., 1.1.0) first.");
//       return;
//     }
//     setBusyListingId(listingId);
//     setNotice(null);
//     try {
//       if (file) {
//         const fd = new FormData();
//         fd.append("version", version);
//         if (changelog) fd.append("changelog", changelog);
//         fd.append("bundle", file);
//         fd.append("archive", file);
//         await publishNewVersion(listingId, fd);
//       } else {
//         await publishNewVersion(listingId, {
//           version,
//           ...(changelog ? { changelog } : {}),
//         });
//       }
//       setNotice(
//         `Version ${version} released and sent for AI + Admin review.`
//       );
//       setVersionInputs((prev) => ({ ...prev, [listingId]: "" }));
//       setChangelogInputs((prev) => ({ ...prev, [listingId]: "" }));
//       setVersionFiles((prev) => ({ ...prev, [listingId]: null }));
//       setFileInputKeys((prev) => ({
//         ...prev,
//         [listingId]: (prev[listingId] || 0) + 1,
//       }));
//       await fetchSellerDashboard(statusFilter);
//     } catch (err) {
//       setNotice(err.message);
//     } finally {
//       setBusyListingId(null);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
//       <div className="max-w-6xl mx-auto space-y-8">
//         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
//           <div>
//             <button
//               onClick={() => navigate("/marketplace")}
//               className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white mb-2 cursor-pointer"
//             >
//               <ArrowLeft className="w-4 h-4" /> Back to Marketplace
//             </button>
//             <h1 className="text-3xl font-bold">Seller Dashboard</h1>
//           </div>

//           <button
//             onClick={() => navigate("/marketplace/publish")}
//             className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold self-start cursor-pointer"
//           >
//             <PlusCircle className="w-4 h-4" /> New Listing
//           </button>
//         </div>

//         {/* Metrics */}
//         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//           <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
//             <div className="text-xs text-white/50">Total Listings</div>
//             <div className="text-2xl font-bold mt-1">
//               {sellerStats?.totalListings ?? sellerListings.length}
//             </div>
//           </div>
//           <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
//             <div className="text-xs text-white/50">Total Sales</div>
//             <div className="text-2xl font-bold mt-1">
//               {sellerStats?.totalSales ?? 0}
//             </div>
//           </div>
//           <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
//             <div className="text-xs text-white/50">Net Earnings</div>
//             <div className="text-2xl font-bold mt-1">
//               ${Number(sellerStats?.netEarnings ?? 0).toFixed(2)}
//             </div>
//           </div>
//         </div>

//         {/* Status Filter */}
//         <div className="flex flex-wrap gap-2">
//           {["", "draft", "pending_approval", "approved", "rejected"].map((st) => (
//             <button
//               key={st || "all"}
//               onClick={() => setStatusFilter(st)}
//               className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
//                 statusFilter === st
//                   ? "bg-indigo-600 text-white"
//                   : "bg-white/10 text-white/70 hover:bg-white/15"
//               }`}
//             >
//               {st ? st.replace("_", " ") : "All"}
//             </button>
//           ))}
//         </div>

//         {notice && (
//           <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-sm">
//             {notice}
//           </div>
//         )}

//         {error && (
//           <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
//             {error}
//           </div>
//         )}

//         {loading ? (
//           <div className="h-40 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
//         ) : sellerListings.length === 0 ? (
//           <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/10 text-center text-white/60">
//             No listings in this view.
//           </div>
//         ) : (
//           <div className="space-y-4">
//             {sellerListings.map((item) => {
//               const details = getSellerReviewDetails(item);
//               const isBusy = busyListingId === item._id;
//               const showResubmit =
//                 item.status === "draft" ||
//                 item.status === "rejected" ||
//                 item.status === "approved";
//               const isReportExpanded = Boolean(expandedReportIds[item._id]);

//               return (
//                 <div
//                   key={item._id}
//                   className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
//                 >
//                   <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
//                     <div className="space-y-2.5 flex-1">
//                       <div className="flex flex-wrap items-center gap-2.5">
//                         <h2 className="text-lg font-bold">{item.title}</h2>
//                         <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-white/80 capitalize">
//                           {(item.status || "draft").replace("_", " ")}
//                         </span>
//                         <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/80 font-medium">
//                           {formatListingPrice(item)}
//                         </span>
//                         <span
//                           className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full border ${details.studioPermissionTone}`}
//                         >
//                           <ShieldCheck className="w-3.5 h-3.5" />
//                           {details.studioPermissionLabel}
//                         </span>
//                       </div>

//                       <p className="text-sm text-white/60">
//                         {item.shortSummary || item.description}
//                       </p>

//                       <div className="flex flex-wrap items-center gap-4 text-xs text-white/50">
//                         <span>{item.salesCount ?? 0} sales</span>
//                         <span>
//                           Net: ${Number(item.totalEarnings ?? 0).toFixed(2)}
//                         </span>
//                         {item.slug && <span>/{item.slug}</span>}
//                       </div>

//                       {(details.accuracy !== null ||
//                         details.correctionRate !== null ||
//                         details.moderationDecision ||
//                         details.feedback ||
//                         details.requiredCorrections.length > 0 ||
//                         details.suggestions.length > 0 ||
//                         details.prioritizedRecommendations.length > 0 ||
//                         details.fullReport) && (
//                         <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-100 space-y-2.5">
//                           <div className="flex flex-wrap items-center justify-between gap-2">
//                             <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-200">
//                               <Sparkles className="w-4 h-4 shrink-0" />
//                               AI Review & Moderation Feedback
//                             </span>
//                             <div className="flex flex-wrap items-center gap-3">
//                               {details.moderationDecision && (
//                                 <span className="px-2 py-0.5 rounded-md bg-white/[0.08] text-indigo-100 font-medium">
//                                   Decision: {details.moderationDecision}
//                                 </span>
//                               )}
//                               {details.accuracy !== null && (
//                                 <span>
//                                   Accuracy: <strong>{details.accuracy}%</strong>
//                                 </span>
//                               )}
//                               {details.correctionRate !== null && (
//                                 <span>
//                                   Correction Rate:{" "}
//                                   <strong>{details.correctionRate}%</strong>
//                                 </span>
//                               )}
//                             </div>
//                           </div>

//                           {details.feedback && (
//                             <p className="text-white/80 whitespace-pre-wrap">
//                               {details.feedback}
//                             </p>
//                           )}

//                           {details.requiredCorrections.length > 0 && (
//                             <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 space-y-1">
//                               <div className="font-semibold text-amber-200 inline-flex items-center gap-1.5">
//                                 <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
//                                 Required Corrections:
//                               </div>
//                               <ul className="list-disc pl-5 space-y-1 text-amber-100/90">
//                                 {details.requiredCorrections.map((reqItem, idx) => (
//                                   <li key={idx}>{reqItem}</li>
//                                 ))}
//                               </ul>
//                             </div>
//                           )}

//                           {details.suggestions.length > 0 && (
//                             <div>
//                               <div className="font-medium text-indigo-200 mb-1">
//                                 Suggested Modifications:
//                               </div>
//                               <ul className="list-disc pl-5 space-y-1 text-white/80">
//                                 {details.suggestions.map((sug, idx) => (
//                                   <li key={idx}>{sug}</li>
//                                 ))}
//                               </ul>
//                             </div>
//                           )}

//                           {details.prioritizedRecommendations.length > 0 && (
//                             <div className="space-y-1.5">
//                               <div className="font-medium text-indigo-200">
//                                 Prioritized Recommendations:
//                               </div>
//                               <div className="space-y-1.5">
//                                 {details.prioritizedRecommendations.map(
//                                   (rec, idx) => (
//                                     <div
//                                       key={idx}
//                                       className="p-2.5 rounded-lg bg-black/30 border border-white/10 space-y-0.5"
//                                     >
//                                       <div className="font-semibold text-white">
//                                         {rec.title}{" "}
//                                         <span className="font-normal text-indigo-200">
//                                           [{rec.priority || rec.severity || "Medium"} •{" "}
//                                           {rec.category || "General"} •{" "}
//                                           {rec.complexity || "Medium"}]
//                                         </span>
//                                       </div>
//                                       {rec.explanation && (
//                                         <p className="text-white/75">
//                                           {rec.explanation}
//                                         </p>
//                                       )}
//                                       {rec.solution && (
//                                         <p className="text-emerald-200/90">
//                                           Fix: {rec.solution}
//                                         </p>
//                                       )}
//                                     </div>
//                                   )
//                                 )}
//                               </div>
//                             </div>
//                           )}

//                           {details.fullReport && (
//                             <div className="pt-1">
//                               <button
//                                 type="button"
//                                 onClick={() => toggleReport(item._id)}
//                                 className="inline-flex items-center gap-1 text-indigo-200 hover:text-white font-medium cursor-pointer"
//                               >
//                                 {isReportExpanded ? (
//                                   <>
//                                     <ChevronUp className="w-3.5 h-3.5" /> Hide
//                                     Full Review Report
//                                   </>
//                                 ) : (
//                                   <>
//                                     <ChevronDown className="w-3.5 h-3.5" /> View
//                                     Full Review Report
//                                   </>
//                                 )}
//                               </button>
//                               {isReportExpanded && (
//                                 <pre className="mt-2 p-3 rounded-lg bg-black/50 border border-white/10 text-white/80 whitespace-pre-wrap font-sans overflow-x-auto max-h-96 overflow-y-auto">
//                                   {details.fullReport}
//                                 </pre>
//                               )}
//                             </div>
//                           )}
//                         </div>
//                       )}
//                     </div>

//                     {showResubmit && (
//                       <button
//                         disabled={isBusy}
//                         onClick={() => handleResubmit(item._id)}
//                         className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold self-start cursor-pointer"
//                       >
//                         <Send className="w-3.5 h-3.5" /> Submit for AI & Admin Review
//                       </button>
//                     )}
//                   </div>

//                   {/* New Version Bar */}
//                   <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
//                     <input
//                       type="text"
//                       placeholder="Version (e.g. 1.1.0)"
//                       value={versionInputs[item._id] || ""}
//                       onChange={(e) =>
//                         setVersionInputs((prev) => ({
//                           ...prev,
//                           [item._id]: e.target.value,
//                         }))
//                       }
//                       className="sm:w-36 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs"
//                     />
//                     <input
//                       type="text"
//                       placeholder="Changelog (optional)"
//                       value={changelogInputs[item._id] || ""}
//                       onChange={(e) =>
//                         setChangelogInputs((prev) => ({
//                           ...prev,
//                           [item._id]: e.target.value,
//                         }))
//                       }
//                       className="sm:w-52 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs"
//                     />
//                     <input
//                       key={fileInputKeys[item._id] || 0}
//                       type="file"
//                       accept=".zip,application/zip"
//                       onChange={(e) =>
//                         setVersionFiles((prev) => ({
//                           ...prev,
//                           [item._id]: e.target.files?.[0] || null,
//                         }))
//                       }
//                       className="flex-1 text-xs text-white/70 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-white/10 file:text-white"
//                     />
//                     <button
//                       disabled={isBusy}
//                       onClick={() => handleReleaseVersion(item._id)}
//                       className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-medium cursor-pointer"
//                     >
//                       <UploadCloud className="w-3.5 h-3.5" /> Release Version
//                     </button>
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }




import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  PlusCircle,
  Send,
  UploadCloud,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";
import MarketplaceLayout from "../../components/MarketplaceLayout";

function getStudioPermissionBadge(item) {
  if (!item) {
    return {
      label: "VibeSite Studio Permission: Pending Admin Review",
      tone: "bg-amber-500/15 text-amber-200 border-amber-500/30",
    };
  }

  if (
    item.studioAccessStatus === "denied" ||
    item.studioAccessStatus === "revoked" ||
    item.status === "rejected"
  ) {
    return {
      label: "VibeSite Studio Permission: Denied",
      tone: "bg-rose-500/15 text-rose-200 border-rose-500/30",
    };
  }

  const granted =
    typeof item.studioPermissionGranted === "boolean"
      ? item.studioPermissionGranted
      : typeof item.moderation?.studioPermissionGranted === "boolean"
      ? item.moderation.studioPermissionGranted
      : typeof item.moderation?.studioUploadPermission === "boolean"
      ? item.moderation.studioUploadPermission
      : item.status === "approved";

  if (granted && item.status === "approved") {
    return {
      label: "VibeSite Studio Permission: Granted",
      tone: "bg-emerald-500/15 text-emerald-200 border-emerald-500/30",
    };
  }

  if (granted && item.status !== "approved") {
    return {
      label: "VibeSite Studio Permission: Enabled (Awaiting Approval)",
      tone: "bg-indigo-500/15 text-indigo-200 border-indigo-500/30",
    };
  }

  return {
    label: "VibeSite Studio Permission: Pending Admin Review",
    tone: "bg-amber-500/15 text-amber-200 border-amber-500/30",
  };
}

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
  const requiredCorrections = Array.isArray(ai.requiredCorrections)
    ? ai.requiredCorrections
    : [];
  const prioritizedRecommendations = Array.isArray(
    ai.prioritizedRecommendations
  )
    ? ai.prioritizedRecommendations
    : [];
  const fullReport =
    typeof item?.moderation?.fullReport === "string"
      ? item.moderation.fullReport
      : typeof ai.report === "string"
      ? ai.report
      : "";

  const permissionBadge = getStudioPermissionBadge(item);

  return {
    accuracy,
    correctionRate,
    moderationDecision: ai.moderationDecision || null,
    suggestions,
    requiredCorrections,
    prioritizedRecommendations,
    fullReport,
    feedback: item?.moderation?.feedback || "",
    studioPermissionLabel: permissionBadge.label,
    studioPermissionTone: permissionBadge.tone,
  };
}

function formatListingPrice(item) {
  const amount = Number(item?.priceAmount ?? item?.price ?? 0);
  if (item?.pricingType === "free" || amount <= 0) return "Free";
  const currency = item?.currency || "USD";
  const prefix = currency === "USD" ? "$" : `${currency} `;
  return `${prefix}${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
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
  const [changelogInputs, setChangelogInputs] = useState({});
  const [versionFiles, setVersionFiles] = useState({});
  const [fileInputKeys, setFileInputKeys] = useState({});
  const [expandedReportIds, setExpandedReportIds] = useState({});
  const [busyListingId, setBusyListingId] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    fetchSellerDashboard(statusFilter).catch(() => {});
  }, [fetchSellerDashboard, statusFilter]);

  const toggleReport = (listingId) => {
    setExpandedReportIds((prev) => ({
      ...prev,
      [listingId]: !prev[listingId],
    }));
  };

  const handleResubmit = async (listingId) => {
    setBusyListingId(listingId);
    setNotice(null);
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
    } finally {
      setBusyListingId(null);
    }
  };

  const handleReleaseVersion = async (listingId) => {
    const version = (versionInputs[listingId] || "").trim();
    const changelog = (changelogInputs[listingId] || "").trim();
    const file = versionFiles[listingId];
    if (!version) {
      setNotice("Enter a version number (e.g., 1.1.0) first.");
      return;
    }
    setBusyListingId(listingId);
    setNotice(null);
    try {
      if (file) {
        const fd = new FormData();
        fd.append("version", version);
        if (changelog) fd.append("changelog", changelog);
        fd.append("bundle", file);
        fd.append("archive", file);
        await publishNewVersion(listingId, fd);
      } else {
        await publishNewVersion(listingId, {
          version,
          ...(changelog ? { changelog } : {}),
        });
      }
      setNotice(
        `Version ${version} released and sent for AI + Admin review.`
      );
      setVersionInputs((prev) => ({ ...prev, [listingId]: "" }));
      setChangelogInputs((prev) => ({ ...prev, [listingId]: "" }));
      setVersionFiles((prev) => ({ ...prev, [listingId]: null }));
      setFileInputKeys((prev) => ({
        ...prev,
        [listingId]: (prev[listingId] || 0) + 1,
      }));
      await fetchSellerDashboard(statusFilter);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusyListingId(null);
    }
  };

  return (
    <MarketplaceLayout page="seller-dashboard">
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
                const isBusy = busyListingId === item._id;
                const showResubmit =
                  item.status === "draft" ||
                  item.status === "rejected" ||
                  item.status === "approved";
                const isReportExpanded = Boolean(expandedReportIds[item._id]);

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
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/80 font-medium">
                            {formatListingPrice(item)}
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

                        <div className="flex flex-wrap items-center gap-4 text-xs text-white/50">
                          <span>{item.salesCount ?? 0} sales</span>
                          <span>
                            Net: ${Number(item.totalEarnings ?? 0).toFixed(2)}
                          </span>
                          {item.slug && <span>/{item.slug}</span>}
                        </div>

                        {(details.accuracy !== null ||
                          details.correctionRate !== null ||
                          details.moderationDecision ||
                          details.feedback ||
                          details.requiredCorrections.length > 0 ||
                          details.suggestions.length > 0 ||
                          details.prioritizedRecommendations.length > 0 ||
                          details.fullReport) && (
                          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-100 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-200">
                                <Sparkles className="w-4 h-4 shrink-0" />
                                AI Review & Moderation Feedback
                              </span>
                              <div className="flex flex-wrap items-center gap-3">
                                {details.moderationDecision && (
                                  <span className="px-2 py-0.5 rounded-md bg-white/[0.08] text-indigo-100 font-medium">
                                    Decision: {details.moderationDecision}
                                  </span>
                                )}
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
                              <p className="text-white/80 whitespace-pre-wrap">
                                {details.feedback}
                              </p>
                            )}

                            {details.requiredCorrections.length > 0 && (
                              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 space-y-1">
                                <div className="font-semibold text-amber-200 inline-flex items-center gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  Required Corrections:
                                </div>
                                <ul className="list-disc pl-5 space-y-1 text-amber-100/90">
                                  {details.requiredCorrections.map((reqItem, idx) => (
                                    <li key={idx}>{reqItem}</li>
                                  ))}
                                </ul>
                              </div>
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

                            {details.prioritizedRecommendations.length > 0 && (
                              <div className="space-y-1.5">
                                <div className="font-medium text-indigo-200">
                                  Prioritized Recommendations:
                                </div>
                                <div className="space-y-1.5">
                                  {details.prioritizedRecommendations.map(
                                    (rec, idx) => (
                                      <div
                                        key={idx}
                                        className="p-2.5 rounded-lg bg-black/30 border border-white/10 space-y-0.5"
                                      >
                                        <div className="font-semibold text-white">
                                          {rec.title}{" "}
                                          <span className="font-normal text-indigo-200">
                                            [{rec.priority || rec.severity || "Medium"} •{" "}
                                            {rec.category || "General"} •{" "}
                                            {rec.complexity || "Medium"}]
                                          </span>
                                        </div>
                                        {rec.explanation && (
                                          <p className="text-white/75">
                                            {rec.explanation}
                                          </p>
                                        )}
                                        {rec.solution && (
                                          <p className="text-emerald-200/90">
                                            Fix: {rec.solution}
                                          </p>
                                        )}
                                      </div>
                                    )
                                  )}
                                </div>
                              </div>
                            )}

                            {details.fullReport && (
                              <div className="pt-1">
                                <button
                                  type="button"
                                  onClick={() => toggleReport(item._id)}
                                  className="inline-flex items-center gap-1 text-indigo-200 hover:text-white font-medium cursor-pointer"
                                >
                                  {isReportExpanded ? (
                                    <>
                                      <ChevronUp className="w-3.5 h-3.5" /> Hide
                                      Full Review Report
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown className="w-3.5 h-3.5" /> View
                                      Full Review Report
                                    </>
                                  )}
                                </button>
                                {isReportExpanded && (
                                  <pre className="mt-2 p-3 rounded-lg bg-black/50 border border-white/10 text-white/80 whitespace-pre-wrap font-sans overflow-x-auto max-h-96 overflow-y-auto">
                                    {details.fullReport}
                                  </pre>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {showResubmit && (
                        <button
                          disabled={isBusy}
                          onClick={() => handleResubmit(item._id)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold self-start cursor-pointer"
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
                        className="sm:w-36 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Changelog (optional)"
                        value={changelogInputs[item._id] || ""}
                        onChange={(e) =>
                          setChangelogInputs((prev) => ({
                            ...prev,
                            [item._id]: e.target.value,
                          }))
                        }
                        className="sm:w-52 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs"
                      />
                      <input
                        key={fileInputKeys[item._id] || 0}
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
                        disabled={isBusy}
                        onClick={() => handleReleaseVersion(item._id)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-medium cursor-pointer"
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
    </MarketplaceLayout>
  );
}