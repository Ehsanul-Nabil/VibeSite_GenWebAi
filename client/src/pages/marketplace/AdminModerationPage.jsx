// import React, { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   ArrowLeft,
//   CheckCircle2,
//   XCircle,
//   ShieldCheck,
//   Sparkles,
//   FolderTree,
//   FileWarning,
//   Terminal,
//   SlidersHorizontal,
//   ChevronDown,
//   ChevronUp,
//   AlertTriangle,
// } from "lucide-react";
// import { useMarketplace } from "../../context/MarketplaceContext";
// import { useAppContext } from "../../context/AppContext";
// import MarketplaceLayout from "../../components/MarketplaceLayout";

// const STATUS_TABS = [
//   { key: "pending_approval", label: "Pending Approval" },
//   { key: "approved", label: "Approved" },
//   { key: "rejected", label: "Rejected" },
// ];

// function getStudioBadge(item) {
//   const granted =
//     Boolean(item?.studioPermissionGranted) ||
//     item?.studioAccessStatus === "granted";
//   if (granted) {
//     return {
//       label: "Studio Access: Granted",
//       className:
//         "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
//     };
//   }
//   if (
//     item?.studioAccessStatus === "denied" ||
//     item?.studioAccessStatus === "revoked"
//   ) {
//     return {
//       label:
//         item?.studioAccessStatus === "revoked"
//           ? "Studio Access: Revoked"
//           : "Studio Access: Denied",
//       className: "bg-red-500/15 border-red-500/30 text-red-300",
//     };
//   }
//   return {
//     label: "Studio Access: Pending",
//     className: "bg-amber-500/15 border-amber-500/30 text-amber-300",
//   };
// }

// function getStatusBadge(status) {
//   switch (status) {
//     case "approved":
//       return {
//         label: "Approved",
//         className:
//           "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
//       };
//     case "rejected":
//       return {
//         label: "Rejected",
//         className: "bg-red-500/15 border-red-500/30 text-red-300",
//       };
//     default:
//       return {
//         label: "Pending Approval",
//         className: "bg-amber-500/15 border-amber-500/30 text-amber-300",
//       };
//   }
// }

// export default function AdminModerationPage() {
//   const navigate = useNavigate();
//   const { user } = useAppContext();
//   const {
//     adminListings,
//     loading,
//     error,
//     fetchAdminListings,
//     moderateListing,
//   } = useMarketplace();

//   const [statusTab, setStatusTab] = useState("pending_approval");
//   const [notesById, setNotesById] = useState({});
//   const [grantStudioById, setGrantStudioById] = useState({});
//   const [expandedIds, setExpandedIds] = useState({});
//   const [expandedReportIds, setExpandedReportIds] = useState({});
//   const [editActionsById, setEditActionsById] = useState({});
//   const [fileFilterById, setFileFilterById] = useState({});
//   const [cardFeedbackById, setCardFeedbackById] = useState({});
//   const [banner, setBanner] = useState(null);
//   const [busyId, setBusyId] = useState(null);

//   const isAdmin = String(user?.role || "").toLowerCase() === "admin";

//   useEffect(() => {
//     if (!isAdmin) return;
//     fetchAdminListings(statusTab).catch(() => {});
//   }, [isAdmin, statusTab, fetchAdminListings]);

//   useEffect(() => {
//     setGrantStudioById((prev) => {
//       const next = { ...prev };
//       for (const item of adminListings) {
//         if (next[item._id] === undefined) {
//           next[item._id] =
//             item.studioPermissionGranted !== undefined
//               ? Boolean(item.studioPermissionGranted)
//               : true;
//         }
//       }
//       return next;
//     });
//   }, [adminListings]);

//   const toggleExpand = (id) => {
//     setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
//   };

//   const toggleReport = (id) => {
//     setExpandedReportIds((prev) => ({ ...prev, [id]: !prev[id] }));
//   };

//   const toggleEditActions = (id, item) => {
//     setEditActionsById((prev) => {
//       const nextOpen = !prev[id];
//       if (nextOpen) {
//         setGrantStudioById((gPrev) => ({
//           ...gPrev,
//           [id]:
//             gPrev[id] !== undefined
//               ? gPrev[id]
//               : Boolean(
//                   item?.studioPermissionGranted ??
//                     item?.studioAccessStatus === "granted"
//                 ),
//         }));
//       }
//       return { ...prev, [id]: nextOpen };
//     });
//   };

//   const handleModerate = async (item, decision) => {
//     const id = item._id;
//     const note = (notesById[id] || "").trim();
//     const grantStudioPermission =
//       grantStudioById[id] !== undefined ? Boolean(grantStudioById[id]) : true;

//     if (decision === "reject" && !note) {
//       const msg = "Please provide a rejection reason before rejecting.";
//       setCardFeedbackById((prev) => ({
//         ...prev,
//         [id]: { type: "error", message: msg },
//       }));
//       setBanner({ type: "error", message: msg });
//       return;
//     }

//     const effectiveStudioGranted =
//       decision === "approve" ? grantStudioPermission : false;
//     const effectiveStudioStatus =
//       decision === "approve"
//         ? grantStudioPermission
//           ? "granted"
//           : "denied"
//         : "denied";

//     setBusyId(id);
//     setBanner(null);
//     setCardFeedbackById((prev) => {
//       const copy = { ...prev };
//       delete copy[id];
//       return copy;
//     });

//     try {
//       await moderateListing(id, {
//         decision,
//         feedback: note,
//         note,
//         studioPermissionGranted: effectiveStudioGranted,
//         studioUploadPermission: effectiveStudioGranted,
//         studioAccessStatus: effectiveStudioStatus,
//         grantStudioPermission: effectiveStudioGranted,
//       });

//       const confirmation =
//         decision === "approve"
//           ? grantStudioPermission
//             ? `Confirmed: "${item.title}" is approved and VibeSite Studio permission is granted.`
//             : `Confirmed: "${item.title}" is approved (VibeSite Studio permission not granted).`
//           : `Confirmed: "${item.title}" was rejected and Studio access is denied.`;

//       setCardFeedbackById((prev) => ({
//         ...prev,
//         [id]: { type: "success", message: confirmation },
//       }));
//       setBanner({ type: "success", message: confirmation });

//       if (statusTab === "pending_approval") {
//         setEditActionsById((prev) => ({ ...prev, [id]: false }));
//       }
//       await fetchAdminListings(statusTab).catch(() => {});
//     } catch (err) {
//       const msg = err?.message || "Moderation action failed.";
//       setCardFeedbackById((prev) => ({
//         ...prev,
//         [id]: { type: "error", message: msg },
//       }));
//       setBanner({ type: "error", message: msg });
//     } finally {
//       setBusyId(null);
//     }
//   };

//   if (!isAdmin) {
//     return (
//       <MarketplaceLayout page="admin">
//         <div className="min-h-screen bg-[#040404] text-white px-6 py-12">
//           <div className="max-w-2xl mx-auto p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
//             <div className="flex items-center gap-2 text-amber-300">
//               <ShieldCheck className="w-5 h-5" />
//               <h1 className="text-xl font-bold">Admin Access Required</h1>
//             </div>
//             <p className="text-sm text-white/65">
//               Sign in with an administrator account to inspect marketplace
//               submissions and grant VibeSite Studio permission.
//             </p>
//             <button
//               type="button"
//               onClick={() => navigate("/marketplace")}
//               className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
//             >
//               <ArrowLeft className="w-4 h-4" /> Back to Marketplace
//             </button>
//           </div>
//         </div>
//       </MarketplaceLayout>
//     );
//   }

//   return (
//     <MarketplaceLayout page="admin">
//       <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
//         <div className="max-w-5xl mx-auto space-y-8">
//           <div className="space-y-3">
//             <button
//               type="button"
//               onClick={() => navigate("/marketplace")}
//               className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
//             >
//               <ArrowLeft className="w-4 h-4" /> Back to Marketplace
//             </button>
//             <h1 className="text-3xl font-bold">Marketplace Moderation</h1>
//             <p className="text-sm text-white/60">
//               Inspect project structure, flagged files, and AI review metrics
//               before granting or denying VibeSite Studio access.
//             </p>
//           </div>

//           <div className="flex flex-wrap items-center gap-2">
//             {STATUS_TABS.map((tab) => {
//               const active = statusTab === tab.key;
//               return (
//                 <button
//                   key={tab.key}
//                   type="button"
//                   onClick={() => setStatusTab(tab.key)}
//                   className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
//                     active
//                       ? "bg-indigo-600 text-white"
//                       : "bg-white/[0.04] text-white/70 hover:bg-white/[0.08] border border-white/10"
//                   }`}
//                 >
//                   {tab.label}
//                 </button>
//               );
//             })}
//           </div>

//           {banner && (
//             <div
//               className={`p-4 rounded-xl border text-sm flex items-center gap-2 ${
//                 banner.type === "error"
//                   ? "bg-red-500/10 border-red-500/30 text-red-300"
//                   : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
//               }`}
//             >
//               {banner.type === "error" ? (
//                 <XCircle className="w-4 h-4 shrink-0" />
//               ) : (
//                 <CheckCircle2 className="w-4 h-4 shrink-0" />
//               )}
//               <span>{banner.message}</span>
//             </div>
//           )}

//           {error && (
//             <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
//               {error}
//             </div>
//           )}

//           {loading ? (
//             <div className="space-y-4">
//               {[1, 2].map((n) => (
//                 <div
//                   key={n}
//                   className="h-48 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse"
//                 />
//               ))}
//             </div>
//           ) : adminListings.length === 0 ? (
//             <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/10 text-center text-sm text-white/55">
//               No listings in{" "}
//               <strong className="text-white/85">
//                 {STATUS_TABS.find((t) => t.key === statusTab)?.label || statusTab}
//               </strong>
//               .
//             </div>
//           ) : (
//             <div className="space-y-6">
//               {adminListings.map((item) => {
//                 const id = item._id;
//                 const studioBadge = getStudioBadge(item);
//                 const statusBadge = getStatusBadge(item.status);
//                 const isAlreadyApproved = item.status === "approved";
//                 const isEditingDecision = Boolean(editActionsById[id]);
//                 const showActionControls = !isAlreadyApproved || isEditingDecision;

//                 const activeVer =
//                   item.activeVersionId && typeof item.activeVersionId === "object"
//                     ? item.activeVersionId
//                     : null;
//                 const archiveManifest = activeVer?.archiveManifest || {};
//                 const manifestFiles = Array.isArray(archiveManifest.files)
//                   ? archiveManifest.files
//                   : Array.isArray(activeVer?.manifestFiles)
//                   ? activeVer.manifestFiles
//                   : [];
//                 const flaggedFiles = Array.isArray(archiveManifest.flaggedFiles)
//                   ? archiveManifest.flaggedFiles
//                   : Array.isArray(activeVer?.flaggedFiles)
//                   ? activeVer.flaggedFiles
//                   : [];
//                 const detectedCommands = Array.isArray(
//                   activeVer?.detectedSetupCommands
//                 )
//                   ? activeVer.detectedSetupCommands
//                   : Array.isArray(item?.setupCommands)
//                   ? item.setupCommands
//                   : [];
//                 const fileFilter = (fileFilterById[id] || "").trim().toLowerCase();
//                 const filteredFiles = fileFilter
//                   ? manifestFiles.filter((f) =>
//                       String(f).toLowerCase().includes(fileFilter)
//                     )
//                   : manifestFiles;

//                 const ai = item.moderation?.aiReview || null;
//                 const suggestions = Array.isArray(ai?.suggestions)
//                   ? ai.suggestions
//                   : [];
//                 const requiredCorrections = Array.isArray(ai?.requiredCorrections)
//                   ? ai.requiredCorrections
//                   : [];
//                 const prioritizedRecommendations = Array.isArray(
//                   ai?.prioritizedRecommendations
//                 )
//                   ? ai.prioritizedRecommendations
//                   : [];
//                 const fullReport =
//                   typeof item?.moderation?.fullReport === "string"
//                     ? item.moderation.fullReport
//                     : typeof ai?.report === "string"
//                     ? ai.report
//                     : "";

//                 const isExpanded = Boolean(expandedIds[id]);
//                 const isReportExpanded = Boolean(expandedReportIds[id]);
//                 const isBusy = busyId === id;
//                 const cardFeedback = cardFeedbackById[id] || null;

//                 return (
//                   <div
//                     key={id}
//                     className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5"
//                   >
//                     <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
//                       <div className="space-y-1.5">
//                         <div className="flex flex-wrap items-center gap-2">
//                           <h2 className="text-xl font-bold">{item.title}</h2>
//                           {item.detectedFramework && (
//                             <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-white/75">
//                               {item.detectedFramework}
//                             </span>
//                           )}
//                           <span
//                             className={`text-xs px-2.5 py-0.5 rounded-full border ${statusBadge.className}`}
//                           >
//                             {statusBadge.label}
//                           </span>
//                           <span
//                             className={`text-xs px-2.5 py-0.5 rounded-full border ${studioBadge.className}`}
//                           >
//                             {studioBadge.label}
//                           </span>
//                         </div>

//                         <p className="text-sm text-white/65">
//                           {item.shortSummary || item.description}
//                         </p>

//                         <div className="flex flex-wrap items-center gap-4 text-xs text-white/50">
//                           {item.sellerName && <span>Seller: {item.sellerName}</span>}
//                           {item.category && <span>Category: {item.category}</span>}
//                           <span>Files: {manifestFiles.length}</span>
//                         </div>
//                       </div>

//                       <div className="flex flex-wrap items-center gap-2 shrink-0">
//                         <button
//                           type="button"
//                           onClick={() => toggleExpand(id)}
//                           className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-medium cursor-pointer"
//                         >
//                           <FolderTree className="w-3.5 h-3.5 text-indigo-300" />
//                           {isExpanded
//                             ? "Hide Structure & Files"
//                             : "Inspect Structure & Files"}
//                         </button>

//                         {isAlreadyApproved && (
//                           <button
//                             type="button"
//                             onClick={() => toggleEditActions(id, item)}
//                             className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-white/80 cursor-pointer"
//                           >
//                             <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
//                             {isEditingDecision
//                               ? "Done Editing"
//                               : "Change Studio / Reject"}
//                           </button>
//                         )}
//                       </div>
//                     </div>

//                     {isExpanded && (
//                       <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-4">
//                         <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
//                           <span className="font-semibold text-white/85">
//                             Archive Manifest ({manifestFiles.length} files)
//                           </span>
//                           <div className="flex flex-wrap gap-1.5">
//                             {(item.techStack || []).map((t) => (
//                               <span
//                                 key={t}
//                                 className="px-2 py-0.5 rounded bg-white/[0.06] text-white/75"
//                               >
//                                 {t}
//                               </span>
//                             ))}
//                           </div>
//                         </div>

//                         {detectedCommands.length > 0 && (
//                           <div className="space-y-1">
//                             <div className="text-xs font-semibold text-white/75 flex items-center gap-1.5">
//                               <Terminal className="w-3.5 h-3.5 text-emerald-400" />
//                               Detected Setup Commands
//                             </div>
//                             <pre className="p-3 rounded-lg bg-black/60 border border-white/10 text-xs text-emerald-200 font-mono overflow-x-auto">
//                               {detectedCommands.join("\n")}
//                             </pre>
//                           </div>
//                         )}

//                         {flaggedFiles.length > 0 && (
//                           <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 space-y-1">
//                             <div className="text-xs font-semibold text-red-300 flex items-center gap-1.5">
//                               <FileWarning className="w-4 h-4" /> Flagged Files (
//                               {flaggedFiles.length})
//                             </div>
//                             <ul className="text-xs text-red-200 list-disc list-inside">
//                               {flaggedFiles.map((f, idx) => (
//                                 <li key={idx}>
//                                   {typeof f === "string"
//                                     ? f
//                                     : `${f.path || f.file}: ${
//                                         f.reason || f.message || "flagged"
//                                       }`}
//                                 </li>
//                               ))}
//                             </ul>
//                           </div>
//                         )}

//                         <div className="space-y-2">
//                           <div className="flex items-center justify-between gap-2">
//                             <span className="text-xs font-semibold text-white/75">
//                               Project File Tree
//                             </span>
//                             <input
//                               type="text"
//                               value={fileFilterById[id] || ""}
//                               onChange={(e) =>
//                                 setFileFilterById((prev) => ({
//                                   ...prev,
//                                   [id]: e.target.value,
//                                 }))
//                               }
//                               placeholder="Filter files..."
//                               className="px-3 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs focus:outline-none focus:border-indigo-500"
//                             />
//                           </div>
//                           <div className="max-h-48 overflow-y-auto p-3 rounded-lg bg-black/60 border border-white/10 text-xs font-mono text-white/75 space-y-0.5">
//                             {filteredFiles.length === 0 ? (
//                               <div className="text-white/40">
//                                 No files match filter.
//                               </div>
//                             ) : (
//                               filteredFiles.map((filePath, idx) => (
//                                 <div key={idx}>{filePath}</div>
//                               ))
//                             )}
//                           </div>
//                         </div>
//                       </div>
//                     )}

//                     {ai && (
//                       <div className="p-4 rounded-xl bg-indigo-500/[0.06] border border-indigo-500/20 space-y-2.5">
//                         <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
//                           <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
//                             <Sparkles className="w-3.5 h-3.5" /> AI Review Report
//                           </span>
//                           <div className="flex flex-wrap items-center gap-3 text-white/65">
//                             {ai.moderationDecision && (
//                               <span className="px-2 py-0.5 rounded bg-white/[0.08] text-indigo-200 font-medium">
//                                 {ai.moderationDecision}
//                               </span>
//                             )}
//                             {typeof ai.accuracyScore === "number" && (
//                               <span>Score: {ai.accuracyScore}/100</span>
//                             )}
//                             {typeof ai.correctionRate === "number" && (
//                               <span>Correction Rate: {ai.correctionRate}%</span>
//                             )}
//                             {ai.studioPermissionRecommendation && (
//                               <span>
//                                 AI Signal:{" "}
//                                 <strong className="text-white/90">
//                                   {ai.studioPermissionRecommendation}
//                                 </strong>
//                               </span>
//                             )}
//                           </div>
//                         </div>

//                         {ai.summary && (
//                           <p className="text-xs text-white/70">{ai.summary}</p>
//                         )}

//                         {requiredCorrections.length > 0 && (
//                           <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 space-y-1">
//                             <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
//                               <AlertTriangle className="w-3.5 h-3.5" />
//                               Required Corrections:
//                             </div>
//                             <ul className="text-xs text-amber-100/90 list-disc list-inside space-y-0.5">
//                               {requiredCorrections.map((reqItem, idx) => (
//                                 <li key={idx}>{reqItem}</li>
//                               ))}
//                             </ul>
//                           </div>
//                         )}

//                         {suggestions.length > 0 && (
//                           <div className="pt-1 space-y-1">
//                             <div className="text-[11px] font-semibold text-indigo-200/80">
//                               AI Modification Suggestions:
//                             </div>
//                             <ul className="text-xs text-white/65 list-disc list-inside space-y-0.5">
//                               {suggestions.map((s, i) => (
//                                 <li key={i}>{s}</li>
//                               ))}
//                             </ul>
//                           </div>
//                         )}

//                         {prioritizedRecommendations.length > 0 && (
//                           <div className="pt-1 space-y-1.5">
//                             <div className="text-[11px] font-semibold text-indigo-200/80">
//                               Prioritized Recommendations:
//                             </div>
//                             <div className="space-y-1.5">
//                               {prioritizedRecommendations.map((rec, idx) => (
//                                 <div
//                                   key={idx}
//                                   className="p-2.5 rounded-lg bg-black/40 border border-white/10 text-xs space-y-0.5"
//                                 >
//                                   <div className="font-semibold text-white/90">
//                                     {rec.title}{" "}
//                                     <span className="font-normal text-indigo-200">
//                                       [{rec.priority || rec.severity || "Medium"} •{" "}
//                                       {rec.category || "General"} •{" "}
//                                       {rec.complexity || "Medium"}]
//                                     </span>
//                                   </div>
//                                   {rec.explanation && (
//                                     <p className="text-white/70">
//                                       {rec.explanation}
//                                     </p>
//                                   )}
//                                   {rec.solution && (
//                                     <p className="text-emerald-200/90">
//                                       Fix: {rec.solution}
//                                     </p>
//                                   )}
//                                 </div>
//                               ))}
//                             </div>
//                           </div>
//                         )}

//                         {fullReport && (
//                           <div className="pt-1">
//                             <button
//                               type="button"
//                               onClick={() => toggleReport(id)}
//                               className="inline-flex items-center gap-1 text-xs text-indigo-200 hover:text-white font-medium cursor-pointer"
//                             >
//                               {isReportExpanded ? (
//                                 <>
//                                   <ChevronUp className="w-3.5 h-3.5" /> Hide Full
//                                   Review Report
//                                 </>
//                               ) : (
//                                 <>
//                                   <ChevronDown className="w-3.5 h-3.5" /> View Full
//                                   Review Report
//                                 </>
//                               )}
//                             </button>
//                             {isReportExpanded && (
//                               <pre className="mt-2 p-3 rounded-lg bg-black/60 border border-white/10 text-xs text-white/80 whitespace-pre-wrap font-sans overflow-x-auto max-h-96 overflow-y-auto">
//                                 {fullReport}
//                               </pre>
//                             )}
//                           </div>
//                         )}
//                       </div>
//                     )}

//                     {cardFeedback && (
//                       <div
//                         className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
//                           cardFeedback.type === "error"
//                             ? "bg-red-500/10 border-red-500/30 text-red-300"
//                             : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
//                         }`}
//                       >
//                         {cardFeedback.type === "error" ? (
//                           <XCircle className="w-4 h-4 shrink-0" />
//                         ) : (
//                           <CheckCircle2 className="w-4 h-4 shrink-0" />
//                         )}
//                         <span>{cardFeedback.message}</span>
//                       </div>
//                     )}

//                     {showActionControls ? (
//                       <div className="space-y-3 pt-2 border-t border-white/10">
//                         <label className="inline-flex items-center gap-2 text-xs text-white/80 cursor-pointer">
//                           <input
//                             type="checkbox"
//                             checked={
//                               grantStudioById[id] !== undefined
//                                 ? Boolean(grantStudioById[id])
//                                 : true
//                             }
//                             onChange={(e) =>
//                               setGrantStudioById((prev) => ({
//                                 ...prev,
//                                 [id]: e.target.checked,
//                               }))
//                             }
//                             className="rounded border-white/20 bg-white/5"
//                           />
//                           <span>Grant VibeSite Studio permission on approval</span>
//                         </label>

//                         <div className="flex flex-col sm:flex-row gap-3">
//                           <input
//                             type="text"
//                             value={notesById[id] || ""}
//                             onChange={(e) =>
//                               setNotesById((prev) => ({
//                                 ...prev,
//                                 [id]: e.target.value,
//                               }))
//                             }
//                             placeholder="Admin note / VibeSite Studio permission note..."
//                             className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//                           />
//                           <button
//                             type="button"
//                             disabled={isBusy}
//                             onClick={() => handleModerate(item, "approve")}
//                             className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
//                           >
//                             <CheckCircle2 className="w-4 h-4" />{" "}
//                             {isAlreadyApproved ? "Update Approval" : "Approve"}
//                           </button>
//                           <button
//                             type="button"
//                             disabled={isBusy}
//                             onClick={() => handleModerate(item, "reject")}
//                             className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
//                           >
//                             <XCircle className="w-4 h-4" /> Reject
//                           </button>
//                         </div>
//                       </div>
//                     ) : (
//                       <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
//                         <span>
//                           Listing is already approved. Click{" "}
//                           <strong className="text-white/85">
//                             Change Studio / Reject
//                           </strong>{" "}
//                           if you need to revoke Studio access or reject it.
//                         </span>
//                       </div>
//                     )}
//                   </div>
//                 );
//               })}
//             </div>
//           )}
//         </div>
//       </div>
//     </MarketplaceLayout>
//   );
// }








import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Sparkles,
  FolderTree,
  FileWarning,
  Terminal,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Eye,
  FileCode2,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import api from "../../api/api";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useAppContext } from "../../context/AppContext";
import MarketplaceLayout from "../../components/MarketplaceLayout";
import FullReviewReport from "../../components/FullReviewReport";

const STATUS_TABS = [
  { key: "pending_approval", label: "Pending Approval" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

function getStudioBadge(item) {
  const granted =
    Boolean(item?.studioPermissionGranted) ||
    item?.studioAccessStatus === "granted";
  if (granted) {
    return {
      label: "Studio Access: Granted",
      className:
        "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
    };
  }
  if (
    item?.studioAccessStatus === "denied" ||
    item?.studioAccessStatus === "revoked"
  ) {
    return {
      label:
        item?.studioAccessStatus === "revoked"
          ? "Studio Access: Revoked"
          : "Studio Access: Denied",
      className: "bg-red-500/15 border-red-500/30 text-red-300",
    };
  }
  return {
    label: "Studio Access: Pending",
    className: "bg-amber-500/15 border-amber-500/30 text-amber-300",
  };
}

function getStatusBadge(status) {
  switch (status) {
    case "approved":
      return {
        label: "Approved",
        className:
          "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
      };
    case "rejected":
      return {
        label: "Rejected",
        className: "bg-red-500/15 border-red-500/30 text-red-300",
      };
    default:
      return {
        label: "Pending Approval",
        className: "bg-amber-500/15 border-amber-500/30 text-amber-300",
      };
  }
}

function getPreviewImages(item) {
  const imgs = [];
  const seen = new Set();

  if (Array.isArray(item?.screenshots)) {
    for (const shot of item.screenshots) {
      const url =
        typeof shot === "string"
          ? shot.trim()
          : String(shot?.url || "").trim();
      if (url && !seen.has(url)) {
        seen.add(url);
        imgs.push({
          url,
          caption:
            typeof shot === "object" && shot?.caption
              ? String(shot.caption).trim()
              : "",
        });
      }
    }
  }

  if (item?.thumbnailUrl && String(item.thumbnailUrl).trim()) {
    const thumb = String(item.thumbnailUrl).trim();
    if (!seen.has(thumb)) {
      seen.add(thumb);
      imgs.unshift({
        url: thumb,
        caption: "Preview Thumbnail",
      });
    }
  }

  return imgs;
}

function normalizeLookupPath(p) {
  const s = String(p || "").trim();
  if (!s) return "";
  return s.startsWith("/") ? s : `/${s}`;
}

export default function AdminModerationPage() {
  const navigate = useNavigate();
  const { user } = useAppContext();
  const {
    adminListings,
    loading,
    error,
    fetchAdminListings,
    moderateListing,
  } = useMarketplace();

  const [statusTab, setStatusTab] = useState("pending_approval");
  const [notesById, setNotesById] = useState({});
  const [grantStudioById, setGrantStudioById] = useState({});
  const [expandedIds, setExpandedIds] = useState({});
  const [expandedReportIds, setExpandedReportIds] = useState({});
  const [editActionsById, setEditActionsById] = useState({});
  const [fileFilterById, setFileFilterById] = useState({});
  const [cardFeedbackById, setCardFeedbackById] = useState({});
  const [banner, setBanner] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [sourceFilesById, setSourceFilesById] = useState({});
  const [sourceLoadingById, setSourceLoadingById] = useState({});
  const [sourceErrorById, setSourceErrorById] = useState({});
  const [selectedFileById, setSelectedFileById] = useState({});

  const isAdmin = String(user?.role || "").toLowerCase() === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    fetchAdminListings(statusTab).catch(() => {});
  }, [isAdmin, statusTab, fetchAdminListings]);

  useEffect(() => {
    setGrantStudioById((prev) => {
      const next = { ...prev };
      for (const item of adminListings) {
        if (next[item._id] === undefined) {
          next[item._id] =
            item.studioPermissionGranted !== undefined
              ? Boolean(item.studioPermissionGranted)
              : true;
        }
      }
      return next;
    });
  }, [adminListings]);

  const fetchSourceFilesForItem = async (item) => {
    const id = item._id;
    const slugOrId = item.slug || id;
    if (sourceFilesById[id] || sourceLoadingById[id]) return;

    setSourceLoadingById((prev) => ({ ...prev, [id]: true }));
    setSourceErrorById((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });

    try {
      const endpoint = `/api/marketplace/listings/${encodeURIComponent(
        slugOrId
      )}/preview-files`;
      const res = await api.get(endpoint);
      const filesObj =
        res?.data?.files && typeof res.data.files === "object"
          ? res.data.files
          : {};
      setSourceFilesById((prev) => ({ ...prev, [id]: filesObj }));
    } catch (err) {
      setSourceErrorById((prev) => ({
        ...prev,
        [id]:
          err?.response?.data?.error?.message ||
          err?.message ||
          "Could not load source files for inspection.",
      }));
    } finally {
      setSourceLoadingById((prev) => ({ ...prev, [id]: false }));
    }
  };

  const toggleExpand = (item) => {
    const id = item._id;
    const nextOpen = !expandedIds[id];
    setExpandedIds((prev) => ({ ...prev, [id]: nextOpen }));
    if (nextOpen) {
      fetchSourceFilesForItem(item);
    }
  };

  const handleSelectFile = async (item, filePath) => {
    const id = item._id;
    setSelectedFileById((prev) => ({ ...prev, [id]: filePath }));
    if (!sourceFilesById[id]) {
      await fetchSourceFilesForItem(item);
    }
  };

  const getFileContent = (id, filePath) => {
    const filesMap = sourceFilesById[id];
    if (!filesMap || typeof filesMap !== "object") return null;

    const candidates = [
      filePath,
      normalizeLookupPath(filePath),
      normalizeLookupPath(filePath).replace(/^\/client/, ""),
      `/client${normalizeLookupPath(filePath)}`,
    ];

    for (const key of candidates) {
      if (key && filesMap[key] !== undefined) {
        const entry = filesMap[key];
        return typeof entry === "string" ? entry : entry?.content ?? "";
      }
    }
    return null;
  };

  const handleOpenPreview = (item) => {
    const target = item.slug || item._id;
    const demoParam = item.demoUrl
      ? `?demoUrl=${encodeURIComponent(item.demoUrl)}`
      : "";
    window.open(
      `/marketplace/preview/${encodeURIComponent(target)}${demoParam}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const toggleReport = (id) => {
    setExpandedReportIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleEditActions = (id, item) => {
    setEditActionsById((prev) => {
      const nextOpen = !prev[id];
      if (nextOpen) {
        setGrantStudioById((gPrev) => ({
          ...gPrev,
          [id]:
            gPrev[id] !== undefined
              ? gPrev[id]
              : Boolean(
                  item?.studioPermissionGranted ??
                    item?.studioAccessStatus === "granted"
                ),
        }));
      }
      return { ...prev, [id]: nextOpen };
    });
  };

  const handleModerate = async (item, decision) => {
    const id = item._id;
    const note = (notesById[id] || "").trim();
    const grantStudioPermission =
      grantStudioById[id] !== undefined ? Boolean(grantStudioById[id]) : true;

    if (decision === "reject" && !note) {
      const msg = "Please provide a rejection reason before rejecting.";
      setCardFeedbackById((prev) => ({
        ...prev,
        [id]: { type: "error", message: msg },
      }));
      setBanner({ type: "error", message: msg });
      return;
    }

    const effectiveStudioGranted =
      decision === "approve" ? grantStudioPermission : false;
    const effectiveStudioStatus =
      decision === "approve"
        ? grantStudioPermission
          ? "granted"
          : "denied"
        : "denied";

    setBusyId(id);
    setBanner(null);
    setCardFeedbackById((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });

    try {
      await moderateListing(id, {
        decision,
        feedback: note,
        note,
        studioPermissionGranted: effectiveStudioGranted,
        studioUploadPermission: effectiveStudioGranted,
        studioAccessStatus: effectiveStudioStatus,
        grantStudioPermission: effectiveStudioGranted,
      });

      const confirmation =
        decision === "approve"
          ? grantStudioPermission
            ? `Confirmed: "${item.title}" is approved and VibeSite Studio permission is granted.`
            : `Confirmed: "${item.title}" is approved (VibeSite Studio permission not granted).`
          : `Confirmed: "${item.title}" was rejected and Studio access is denied.`;

      setCardFeedbackById((prev) => ({
        ...prev,
        [id]: { type: "success", message: confirmation },
      }));
      setBanner({ type: "success", message: confirmation });

      if (statusTab === "pending_approval") {
        setEditActionsById((prev) => ({ ...prev, [id]: false }));
      }
      await fetchAdminListings(statusTab).catch(() => {});
    } catch (err) {
      const msg = err?.message || "Moderation action failed.";
      setCardFeedbackById((prev) => ({
        ...prev,
        [id]: { type: "error", message: msg },
      }));
      setBanner({ type: "error", message: msg });
    } finally {
      setBusyId(null);
    }
  };

  if (!isAdmin) {
    return (
      <MarketplaceLayout page="admin">
        <div className="min-h-screen bg-[#040404] text-white px-6 py-12">
          <div className="max-w-2xl mx-auto p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
            <div className="flex items-center gap-2 text-amber-300">
              <ShieldCheck className="w-5 h-5" />
              <h1 className="text-xl font-bold">Admin Access Required</h1>
            </div>
            <p className="text-sm text-white/65">
              Sign in with an administrator account to inspect marketplace
              submissions and grant VibeSite Studio permission.
            </p>
            <button
              type="button"
              onClick={() => navigate("/marketplace")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Marketplace
            </button>
          </div>
        </div>
      </MarketplaceLayout>
    );
  }

  return (
    <MarketplaceLayout page="admin">
      <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => navigate("/marketplace")}
              className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Marketplace
            </button>
            <h1 className="text-3xl font-bold">Marketplace Moderation</h1>
            <p className="text-sm text-white/60">
              Inspect live preview, screenshots, source files, flagged files, and
              AI review metrics before approving or rejecting.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusTab(tab.key)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-white/[0.04] text-white/70 hover:bg-white/[0.08] border border-white/10"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {banner && (
            <div
              className={`p-4 rounded-xl border text-sm flex items-center gap-2 ${
                banner.type === "error"
                  ? "bg-red-500/10 border-red-500/30 text-red-300"
                  : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              }`}
            >
              {banner.type === "error" ? (
                <XCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{banner.message}</span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-48 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : adminListings.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/10 text-center text-sm text-white/55">
              No listings in{" "}
              <strong className="text-white/85">
                {STATUS_TABS.find((t) => t.key === statusTab)?.label || statusTab}
              </strong>
              .
            </div>
          ) : (
            <div className="space-y-6">
              {adminListings.map((item) => {
                const id = item._id;
                const studioBadge = getStudioBadge(item);
                const statusBadge = getStatusBadge(item.status);
                const isAlreadyApproved = item.status === "approved";
                const isEditingDecision = Boolean(editActionsById[id]);
                const showActionControls = !isAlreadyApproved || isEditingDecision;

                const activeVer =
                  item.activeVersionId && typeof item.activeVersionId === "object"
                    ? item.activeVersionId
                    : null;
                const archiveManifest = activeVer?.archiveManifest || {};
                const manifestFiles = Array.isArray(archiveManifest.files)
                  ? archiveManifest.files
                  : Array.isArray(activeVer?.manifestFiles)
                  ? activeVer.manifestFiles
                  : [];
                const flaggedFiles = Array.isArray(archiveManifest.flaggedFiles)
                  ? archiveManifest.flaggedFiles
                  : Array.isArray(activeVer?.flaggedFiles)
                  ? activeVer.flaggedFiles
                  : [];
                const detectedCommands = Array.isArray(
                  activeVer?.detectedSetupCommands
                )
                  ? activeVer.detectedSetupCommands
                  : Array.isArray(item?.setupCommands)
                  ? item.setupCommands
                  : [];
                const fileFilter = (fileFilterById[id] || "").trim().toLowerCase();
                const filteredFiles = fileFilter
                  ? manifestFiles.filter((f) =>
                      String(f).toLowerCase().includes(fileFilter)
                    )
                  : manifestFiles;

                const previewImages = getPreviewImages(item);
                const selectedFile = selectedFileById[id] || "";
                const selectedFileContent = selectedFile
                  ? getFileContent(id, selectedFile)
                  : null;
                const isLoadingSource = Boolean(sourceLoadingById[id]);
                const sourceError = sourceErrorById[id] || "";

                const ai = item.moderation?.aiReview || null;
                const suggestions = Array.isArray(ai?.suggestions)
                  ? ai.suggestions
                  : [];
                const requiredCorrections = Array.isArray(ai?.requiredCorrections)
                  ? ai.requiredCorrections
                  : [];
                const prioritizedRecommendations = Array.isArray(
                  ai?.prioritizedRecommendations
                )
                  ? ai.prioritizedRecommendations
                  : [];
                const fullReport =
                  typeof item?.moderation?.fullReport === "string"
                    ? item.moderation.fullReport
                    : typeof ai?.report === "string"
                    ? ai.report
                    : "";

                const isExpanded = Boolean(expandedIds[id]);
                const isReportExpanded = Boolean(expandedReportIds[id]);
                const isBusy = busyId === id;
                const cardFeedback = cardFeedbackById[id] || null;

                return (
                  <div
                    key={id}
                    className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-xl font-bold">{item.title}</h2>
                          {item.detectedFramework && (
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-white/75">
                              {item.detectedFramework}
                            </span>
                          )}
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full border ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full border ${studioBadge.className}`}
                          >
                            {studioBadge.label}
                          </span>
                        </div>

                        <p className="text-sm text-white/65">
                          {item.shortSummary || item.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-white/50">
                          {item.sellerName && <span>Seller: {item.sellerName}</span>}
                          {item.category && <span>Category: {item.category}</span>}
                          <span>Files: {manifestFiles.length}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(item)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600/80 hover:bg-indigo-600 border border-indigo-400/30 text-xs font-medium text-white cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Live Preview
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleExpand(item)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-medium cursor-pointer"
                        >
                          <FolderTree className="w-3.5 h-3.5 text-indigo-300" />
                          {isExpanded
                            ? "Hide Structure & Files"
                            : "Inspect Structure & Files"}
                        </button>

                        {isAlreadyApproved && (
                          <button
                            type="button"
                            onClick={() => toggleEditActions(id, item)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-white/80 cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
                            {isEditingDecision
                              ? "Done Editing"
                              : "Change Studio / Reject"}
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
                          <span className="font-semibold text-white/85">
                            Archive Manifest ({manifestFiles.length} files)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {(item.techStack || []).map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 rounded bg-white/[0.06] text-white/75"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>

                        {previewImages.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-xs font-semibold text-white/75 flex items-center gap-1.5">
                              <ImageIcon className="w-3.5 h-3.5 text-indigo-300" />
                              Submitted Screenshots & Thumbnail ({previewImages.length})
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                              {previewImages.map((img, idx) => (
                                <figure
                                  key={`${img.url}-${idx}`}
                                  className="rounded-lg overflow-hidden bg-black/60 border border-white/10"
                                >
                                  <img
                                    src={img.url}
                                    alt={img.caption || `Screenshot ${idx + 1}`}
                                    className="w-full h-36 object-cover"
                                  />
                                  {img.caption && (
                                    <figcaption className="px-2.5 py-1.5 text-[11px] text-white/65 truncate">
                                      {img.caption}
                                    </figcaption>
                                  )}
                                </figure>
                              ))}
                            </div>
                          </div>
                        )}

                        {detectedCommands.length > 0 && (
                          <div className="space-y-1">
                            <div className="text-xs font-semibold text-white/75 flex items-center gap-1.5">
                              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                              Detected Setup Commands
                            </div>
                            <pre className="p-3 rounded-lg bg-black/60 border border-white/10 text-xs text-emerald-200 font-mono overflow-x-auto">
                              {detectedCommands.join("\n")}
                            </pre>
                          </div>
                        )}

                        {flaggedFiles.length > 0 && (
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 space-y-1">
                            <div className="text-xs font-semibold text-red-300 flex items-center gap-1.5">
                              <FileWarning className="w-4 h-4" /> Flagged Files (
                              {flaggedFiles.length})
                            </div>
                            <ul className="text-xs text-red-200 list-disc list-inside">
                              {flaggedFiles.map((f, idx) => (
                                <li key={idx}>
                                  {typeof f === "string"
                                    ? f
                                    : `${f.path || f.file}: ${
                                        f.reason || f.message || "flagged"
                                      }`}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white/75">
                              Project File Tree (click a file to view code)
                            </span>
                            <input
                              type="text"
                              value={fileFilterById[id] || ""}
                              onChange={(e) =>
                                setFileFilterById((prev) => ({
                                  ...prev,
                                  [id]: e.target.value,
                                }))
                              }
                              placeholder="Filter files..."
                              className="px-3 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div className="max-h-48 overflow-y-auto p-2 rounded-lg bg-black/60 border border-white/10 text-xs font-mono text-white/75 space-y-0.5">
                            {filteredFiles.length === 0 ? (
                              <div className="px-2 py-1 text-white/40">
                                No files match filter.
                              </div>
                            ) : (
                              filteredFiles.map((filePath, idx) => {
                                const isSelected = selectedFile === filePath;
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleSelectFile(item, filePath)}
                                    className={`w-full text-left px-2 py-1 rounded transition cursor-pointer ${
                                      isSelected
                                        ? "bg-indigo-600/30 text-indigo-200"
                                        : "hover:bg-white/[0.06] text-white/75"
                                    }`}
                                  >
                                    {filePath}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>

                        {selectedFile && (
                          <div className="space-y-1.5 pt-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-indigo-200 flex items-center gap-1.5 font-mono">
                                <FileCode2 className="w-3.5 h-3.5 text-indigo-400" />
                                {selectedFile}
                              </span>
                              {isLoadingSource && (
                                <span className="inline-flex items-center gap-1 text-white/55">
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  Loading file...
                                </span>
                              )}
                            </div>

                            {sourceError ? (
                              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                                {sourceError}
                              </div>
                            ) : selectedFileContent !== null ? (
                              <pre className="p-3 rounded-lg bg-black/80 border border-white/10 text-xs text-white/85 font-mono overflow-x-auto max-h-80 overflow-y-auto">
                                {selectedFileContent}
                              </pre>
                            ) : !isLoadingSource ? (
                              <div className="p-3 rounded-lg bg-black/60 border border-white/10 text-xs text-white/50">
                                File contents not available in preview bundle
                                (non-frontend or binary file).
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    )}

                    {ai && (
                      <div className="p-4 rounded-xl bg-indigo-500/[0.06] border border-indigo-500/20 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" /> AI Review Report
                          </span>
                          <div className="flex flex-wrap items-center gap-3 text-white/65">
                            {ai.moderationDecision && (
                              <span className="px-2 py-0.5 rounded bg-white/[0.08] text-indigo-200 font-medium">
                                {ai.moderationDecision}
                              </span>
                            )}
                            {typeof ai.accuracyScore === "number" && (
                              <span>Score: {ai.accuracyScore}/100</span>
                            )}
                            {typeof ai.correctionRate === "number" && (
                              <span>Correction Rate: {ai.correctionRate}%</span>
                            )}
                            {ai.studioPermissionRecommendation && (
                              <span>
                                AI Signal:{" "}
                                <strong className="text-white/90">
                                  {ai.studioPermissionRecommendation}
                                </strong>
                              </span>
                            )}
                          </div>
                        </div>

                        {ai.summary && (
                          <p className="text-xs text-white/70">{ai.summary}</p>
                        )}

                        {requiredCorrections.length > 0 && (
                          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 space-y-1">
                            <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Required Corrections:
                            </div>
                            <ul className="text-xs text-amber-100/90 list-disc list-inside space-y-0.5">
                              {requiredCorrections.map((reqItem, idx) => (
                                <li key={idx}>{reqItem}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {suggestions.length > 0 && (
                          <div className="pt-1 space-y-1">
                            <div className="text-[11px] font-semibold text-indigo-200/80">
                              AI Modification Suggestions:
                            </div>
                            <ul className="text-xs text-white/65 list-disc list-inside space-y-0.5">
                              {suggestions.map((s, i) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {prioritizedRecommendations.length > 0 && (
                          <div className="pt-1 space-y-1.5">
                            <div className="text-[11px] font-semibold text-indigo-200/80">
                              Prioritized Recommendations:
                            </div>
                            <div className="space-y-1.5">
                              {prioritizedRecommendations.map((rec, idx) => (
                                <div
                                  key={idx}
                                  className="p-2.5 rounded-lg bg-black/40 border border-white/10 text-xs space-y-0.5"
                                >
                                  <div className="font-semibold text-white/90">
                                    {rec.title}{" "}
                                    <span className="font-normal text-indigo-200">
                                      [{rec.priority || rec.severity || "Medium"} •{" "}
                                      {rec.category || "General"} •{" "}
                                      {rec.complexity || "Medium"}]
                                    </span>
                                  </div>
                                  {rec.explanation && (
                                    <p className="text-white/70">
                                      {rec.explanation}
                                    </p>
                                  )}
                                  {rec.solution && (
                                    <p className="text-emerald-200/90">
                                      Fix: {rec.solution}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {fullReport && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => toggleReport(id)}
                              className="inline-flex items-center gap-1 text-xs text-indigo-200 hover:text-white font-medium cursor-pointer"
                            >
                              {isReportExpanded ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5" /> Hide Full
                                  Review Report
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" /> View Full
                                  Review Report
                                </>
                              )}
                            </button>
                            {isReportExpanded && (
                              <FullReviewReport
                                report={fullReport}
                                ai={ai}
                                flaggedFiles={flaggedFiles}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {cardFeedback && (
                      <div
                        className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                          cardFeedback.type === "error"
                            ? "bg-red-500/10 border-red-500/30 text-red-300"
                            : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        }`}
                      >
                        {cardFeedback.type === "error" ? (
                          <XCircle className="w-4 h-4 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        <span>{cardFeedback.message}</span>
                      </div>
                    )}

                    {showActionControls ? (
                      <div className="space-y-3 pt-2 border-t border-white/10">
                        <label className="inline-flex items-center gap-2 text-xs text-white/80 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={
                              grantStudioById[id] !== undefined
                                ? Boolean(grantStudioById[id])
                                : true
                            }
                            onChange={(e) =>
                              setGrantStudioById((prev) => ({
                                ...prev,
                                [id]: e.target.checked,
                              }))
                            }
                            className="rounded border-white/20 bg-white/5"
                          />
                          <span>Grant VibeSite Studio permission on approval</span>
                        </label>

                        <div className="flex flex-col sm:flex-row gap-3">
                          <input
                            type="text"
                            value={notesById[id] || ""}
                            onChange={(e) =>
                              setNotesById((prev) => ({
                                ...prev,
                                [id]: e.target.value,
                              }))
                            }
                            placeholder="Admin note / VibeSite Studio permission note..."
                            className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleModerate(item, "approve")}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />{" "}
                            {isAlreadyApproved ? "Update Approval" : "Approve"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleModerate(item, "reject")}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" /> Reject
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
                        <span>
                          Listing is already approved. Click{" "}
                          <strong className="text-white/85">
                            Change Studio / Reject
                          </strong>{" "}
                          if you need to revoke Studio access or reject it.
                        </span>
                      </div>
                    )}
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