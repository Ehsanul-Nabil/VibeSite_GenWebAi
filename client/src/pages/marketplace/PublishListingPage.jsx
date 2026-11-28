// import React, { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   ArrowLeft,
//   Upload,
//   FolderGit2,
//   ShieldAlert,
//   CheckCircle2,
//   Sparkles,
//   Wrench,
//   AlertTriangle,
//   ChevronDown,
//   ChevronUp,
// } from "lucide-react";
// import { useMarketplace } from "../../context/MarketplaceContext";

// function extractAiFixes(err) {
//   if (!err) return [];
//   const rawFixes =
//     err?.resolution?.fixes ||
//     err?.error?.resolution?.fixes ||
//     err?.data?.error?.resolution?.fixes ||
//     err?.details?.resolution?.fixes ||
//     [];
//   return Array.isArray(rawFixes) ? rawFixes.map(String).filter(Boolean) : [];
// }

// function formatApiError(err) {
//   if (!err) return "Something went wrong while publishing.";

//   const fieldErrors =
//     err?.details?.fieldErrors ||
//     err?.error?.details?.fieldErrors ||
//     err?.data?.error?.details?.fieldErrors;

//   if (fieldErrors && typeof fieldErrors === "object") {
//     const messages = Object.entries(fieldErrors).flatMap(([field, msgs]) =>
//       Array.isArray(msgs)
//         ? msgs.map((m) => `${field}: ${m}`)
//         : msgs
//         ? [`${field}: ${msgs}`]
//         : []
//     );
//     if (messages.length > 0) {
//       return messages.join(" • ");
//     }
//   }

//   return (
//     err?.error?.message ||
//     err?.data?.error?.message ||
//     err?.message ||
//     "Failed to publish listing."
//   );
// }

// function splitCommaOrLine(input) {
//   return String(input || "")
//     .split(/[\n,]+/)
//     .map((s) => s.trim())
//     .filter(Boolean);
// }

// export default function PublishListingPage() {
//   const navigate = useNavigate();
//   const { inspectLocalArchive, publishFromLocal, publishFromStudio } =
//     useMarketplace();

//   const [mode, setMode] = useState("local"); // "local" | "studio"
//   const [title, setTitle] = useState("");
//   const [shortSummary, setShortSummary] = useState("");
//   const [description, setDescription] = useState("");
//   const [category, setCategory] = useState("saas");
//   const [pricingType, setPricingType] = useState("free");
//   const [price, setPrice] = useState("0");
//   const [tags, setTags] = useState("");
//   const [builtWithInput, setBuiltWithInput] = useState("");
//   const [setupCommandsInput, setSetupCommandsInput] = useState("");
//   const [thumbnailUrl, setThumbnailUrl] = useState("");
//   const [studioProjectId, setStudioProjectId] = useState("");
//   const [zipFile, setZipFile] = useState(null);

//   const [inspection, setInspection] = useState(null);
//   const [aiReview, setAiReview] = useState(null);
//   const [fullReportText, setFullReportText] = useState("");
//   const [showFullReport, setShowFullReport] = useState(false);
//   const [aiFixes, setAiFixes] = useState([]);
//   const [submitting, setSubmitting] = useState(false);
//   const [message, setMessage] = useState(null);
//   const [errMsg, setErrMsg] = useState(null);

//   const validateForm = (parsedTags) => {
//     const trimmedTitle = title.trim();
//     const trimmedSummary = shortSummary.trim();
//     const trimmedDesc = description.trim();

//     if (mode === "local" && !zipFile) {
//       return "Please attach a .zip project bundle.";
//     }
//     if (mode === "studio" && !studioProjectId.trim()) {
//       return "Please enter a VibeSite Studio Project ID.";
//     }
//     if (trimmedTitle.length < 3 || trimmedTitle.length > 140) {
//       return `Title must be between 3 and 140 characters (currently ${trimmedTitle.length}).`;
//     }
//     if (trimmedSummary.length < 10 || trimmedSummary.length > 280) {
//       return `Short Summary must be between 10 and 280 characters (currently ${trimmedSummary.length}).`;
//     }
//     if (trimmedDesc.length < 10 || trimmedDesc.length > 20000) {
//       return `Description must be between 10 and 20,000 characters (currently ${trimmedDesc.length}).`;
//     }
//     if (
//       pricingType === "paid" &&
//       (Number.isNaN(Number(price)) || Number(price) < 0)
//     ) {
//       return "Price must be a valid non-negative number.";
//     }
//     if (parsedTags.length > 25) {
//       return "You can add up to 25 tags.";
//     }
//     return null;
//   };

//   const handleInspect = async () => {
//     if (!zipFile) {
//       setErrMsg("Please select a .zip archive first.");
//       return;
//     }
//     setSubmitting(true);
//     setErrMsg(null);
//     setAiFixes([]);
//     setMessage(null);
//     setAiReview(null);
//     setFullReportText("");
//     setShowFullReport(false);
//     try {
//       const res = await inspectLocalArchive(zipFile);
//       setInspection(res);
//       const ai =
//         res?.aiMetadata ||
//         res?.draftMetadata ||
//         res?.metadata ||
//         res?.aiSuggestion;
//       if (ai) {
//         if (!title && ai.title) setTitle(ai.title);
//         if (!shortSummary && ai.shortSummary) setShortSummary(ai.shortSummary);
//         if (!description && ai.description) setDescription(ai.description);
//         if (!tags && Array.isArray(ai.tags)) setTags(ai.tags.join(", "));
//         if (!tags && Array.isArray(ai.techStack)) setTags(ai.techStack.join(", "));
//         if (!builtWithInput && Array.isArray(ai.builtWith)) {
//           setBuiltWithInput(ai.builtWith.join(", "));
//         }
//         if (!setupCommandsInput && Array.isArray(ai.setupCommands)) {
//           setSetupCommandsInput(ai.setupCommands.join("\n"));
//         }
//       }
//       setMessage("Archive inspected successfully.");
//     } catch (err) {
//       setErrMsg(formatApiError(err));
//       setAiFixes(extractAiFixes(err));
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setSubmitting(true);
//     setErrMsg(null);
//     setAiFixes([]);
//     setMessage(null);
//     setAiReview(null);
//     setFullReportText("");
//     setShowFullReport(false);

//     const parsedTags = tags
//       .split(",")
//       .map((t) => t.trim())
//       .filter(Boolean);

//     const clientError = validateForm(parsedTags);
//     if (clientError) {
//       setErrMsg(clientError);
//       setSubmitting(false);
//       return;
//     }

//     const numericPrice = pricingType === "free" ? 0 : Number(price || 0);
//     const parsedBuiltWith = splitCommaOrLine(builtWithInput);
//     const parsedSetupCommands = splitCommaOrLine(setupCommandsInput);
//     const cleanThumbnail = thumbnailUrl.trim();

//     try {
//       let response;
//       if (mode === "local") {
//         const fd = new FormData();
//         fd.append("archive", zipFile);
//         fd.append("title", title.trim());
//         fd.append("shortSummary", shortSummary.trim());
//         fd.append("description", description.trim());
//         fd.append("category", category);
//         fd.append("pricingType", pricingType);
//         fd.append("price", String(numericPrice));
//         fd.append("priceAmount", String(numericPrice));
//         fd.append("tags", JSON.stringify(parsedTags));
//         if (parsedBuiltWith.length > 0) {
//           fd.append("builtWith", JSON.stringify(parsedBuiltWith));
//         }
//         if (parsedSetupCommands.length > 0) {
//           fd.append("setupCommands", JSON.stringify(parsedSetupCommands));
//         }
//         if (cleanThumbnail) {
//           fd.append("thumbnailUrl", cleanThumbnail);
//         }

//         response = await publishFromLocal(fd);
//       } else {
//         response = await publishFromStudio({
//           studioProjectId: studioProjectId.trim(),
//           title: title.trim(),
//           shortSummary: shortSummary.trim(),
//           description: description.trim(),
//           category,
//           pricingType,
//           price: numericPrice,
//           priceAmount: numericPrice,
//           tags: parsedTags,
//           ...(parsedBuiltWith.length > 0 ? { builtWith: parsedBuiltWith } : {}),
//           ...(parsedSetupCommands.length > 0
//             ? { setupCommands: parsedSetupCommands }
//             : {}),
//           ...(cleanThumbnail ? { thumbnailUrl: cleanThumbnail } : {}),
//         });
//       }

//       const review =
//         response?.aiReview ||
//         response?.data?.aiReview ||
//         response?.listing?.moderation?.aiReview ||
//         null;
//       const report =
//         typeof response?.aiReview?.report === "string"
//           ? response.aiReview.report
//           : typeof response?.listing?.moderation?.fullReport === "string"
//           ? response.listing.moderation.fullReport
//           : "";

//       setAiReview(review);
//       setFullReportText(report);

//       setMessage(
//         "AI review completed with suggestions & metrics! Sent for Admin review to grant VibeSite Studio permission. Redirecting..."
//       );
//       setTimeout(() => navigate("/marketplace/seller"), 2200);
//     } catch (err) {
//       setErrMsg(formatApiError(err));
//       setAiFixes(extractAiFixes(err));
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const suggestions = Array.isArray(aiReview?.suggestions || aiReview?.fixes)
//     ? aiReview.suggestions || aiReview.fixes
//     : [];

//   const requiredCorrections = Array.isArray(aiReview?.requiredCorrections)
//     ? aiReview.requiredCorrections
//     : [];

//   const prioritizedRecommendations = Array.isArray(
//     aiReview?.prioritizedRecommendations
//   )
//     ? aiReview.prioritizedRecommendations
//     : [];

//   const accuracyScore =
//     aiReview?.accuracyScore ??
//     (aiReview?.correctionRate !== undefined
//       ? Math.max(0, 100 - Number(aiReview.correctionRate))
//       : null);

//   const correctionRate =
//     aiReview?.correctionRate ??
//     (accuracyScore !== null ? Math.max(0, 100 - Number(accuracyScore)) : null);

//   return (
//     <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
//       <div className="max-w-3xl mx-auto space-y-6">
//         <button
//           onClick={() => navigate("/marketplace")}
//           className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
//         >
//           <ArrowLeft className="w-4 h-4" /> Back to Marketplace
//         </button>

//         <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
//           <div>
//             <h1 className="text-2xl font-bold">Publish a Marketplace Project</h1>
//             <p className="text-sm text-white/60 mt-1">
//               AI analyzes accuracy, correction rate, and suggestions first; an admin grants final VibeSite Studio upload permission.
//             </p>
//           </div>

//           {/* Source Switcher */}
//           <div className="flex gap-3">
//             <button
//               type="button"
//               onClick={() => setMode("local")}
//               className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
//                 mode === "local"
//                   ? "bg-indigo-600 text-white"
//                   : "bg-white/10 text-white/70"
//               }`}
//             >
//               <Upload className="w-4 h-4" /> Local .ZIP Bundle
//             </button>
//             <button
//               type="button"
//               onClick={() => setMode("studio")}
//               className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
//                 mode === "studio"
//                   ? "bg-indigo-600 text-white"
//                   : "bg-white/10 text-white/70"
//               }`}
//             >
//               <FolderGit2 className="w-4 h-4" /> From VibeSite Studio
//             </button>
//           </div>

//           <form onSubmit={handleSubmit} className="space-y-4">
//             {mode === "local" ? (
//               <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
//                 <label className="block text-sm font-medium">
//                   Project Archive (.zip)
//                 </label>
//                 <div className="flex flex-col sm:flex-row gap-3">
//                   <input
//                     type="file"
//                     accept=".zip,application/zip"
//                     onChange={(e) => setZipFile(e.target.files?.[0] || null)}
//                     className="flex-1 text-sm text-white/80 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-white/10 file:text-white hover:file:bg-white/20"
//                   />
//                   <button
//                     type="button"
//                     disabled={submitting || !zipFile}
//                     onClick={handleInspect}
//                     className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-50 text-sm font-medium cursor-pointer"
//                   >
//                     Inspect & AI Draft
//                   </button>
//                 </div>

//                 {inspection && (
//                   <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 text-xs space-y-1 text-white/75">
//                     <div>
//                       Detected Framework:{" "}
//                       <strong className="text-indigo-300">
//                         {inspection.detectedFramework ||
//                           inspection.framework ||
//                           "Unknown"}
//                       </strong>
//                     </div>
//                     {(inspection.warnings || inspection.findings || []).length >
//                       0 && (
//                       <div className="text-amber-300 flex items-center gap-1.5 pt-1">
//                         <ShieldAlert className="w-4 h-4 shrink-0" />
//                         <span>
//                           {(inspection.warnings || inspection.findings).join(
//                             " • "
//                           )}
//                         </span>
//                       </div>
//                     )}
//                   </div>
//                 )}
//               </div>
//             ) : (
//               <div>
//                 <label className="block text-sm font-medium mb-1">
//                   VibeSite Studio Project ID
//                 </label>
//                 <input
//                   type="text"
//                   value={studioProjectId}
//                   onChange={(e) => setStudioProjectId(e.target.value)}
//                   placeholder="Enter your project ID"
//                   className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//                 />
//               </div>
//             )}

//             <div>
//               <div className="flex items-center justify-between mb-1">
//                 <label className="block text-sm font-medium">Title</label>
//                 <span className="text-xs text-white/50">
//                   Min 3 chars ({title.trim().length}/140)
//                 </span>
//               </div>
//               <input
//                 type="text"
//                 maxLength={140}
//                 value={title}
//                 onChange={(e) => setTitle(e.target.value)}
//                 placeholder="e.g., SaaS Starter Kit with Auth & Billing"
//                 className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div>
//               <div className="flex items-center justify-between mb-1">
//                 <label className="block text-sm font-medium">
//                   Short Summary
//                 </label>
//                 <span className="text-xs text-white/50">
//                   Min 10 chars ({shortSummary.trim().length}/280)
//                 </span>
//               </div>
//               <input
//                 type="text"
//                 maxLength={280}
//                 value={shortSummary}
//                 onChange={(e) => setShortSummary(e.target.value)}
//                 placeholder="At least 10 characters — one-line pitch for catalog cards"
//                 className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div>
//               <div className="flex items-center justify-between mb-1">
//                 <label className="block text-sm font-medium">Description</label>
//                 <span className="text-xs text-white/50">
//                   Min 10 chars ({description.trim().length}/20000)
//                 </span>
//               </div>
//               <textarea
//                 rows={4}
//                 maxLength={20000}
//                 value={description}
//                 onChange={(e) => setDescription(e.target.value)}
//                 placeholder="At least 10 characters — describe setup instructions, included modules, and architecture..."
//                 className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//               <div>
//                 <label className="block text-sm font-medium mb-1">Category</label>
//                 <select
//                   value={category}
//                   onChange={(e) => setCategory(e.target.value)}
//                   className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
//                 >
//                   <option value="saas" className="bg-[#0b0b0f]">SaaS</option>
//                   <option value="dashboards" className="bg-[#0b0b0f]">Dashboards</option>
//                   <option value="ecommerce" className="bg-[#0b0b0f]">E-Commerce</option>
//                   <option value="websites" className="bg-[#0b0b0f]">Websites</option>
//                   <option value="mern" className="bg-[#0b0b0f]">MERN</option>
//                   <option value="nextjs" className="bg-[#0b0b0f]">Next.js</option>
//                   <option value="other" className="bg-[#0b0b0f]">Other</option>
//                 </select>
//               </div>

//               <div>
//                 <label className="block text-sm font-medium mb-1">Pricing</label>
//                 <select
//                   value={pricingType}
//                   onChange={(e) => setPricingType(e.target.value)}
//                   className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
//                 >
//                   <option value="free" className="bg-[#0b0b0f]">Free</option>
//                   <option value="paid" className="bg-[#0b0b0f]">Paid</option>
//                 </select>
//               </div>

//               <div>
//                 <label className="block text-sm font-medium mb-1">
//                   Price (USD)
//                 </label>
//                 <input
//                   type="number"
//                   min="0"
//                   step="0.01"
//                   disabled={pricingType === "free"}
//                   value={pricingType === "free" ? 0 : price}
//                   onChange={(e) => setPrice(e.target.value)}
//                   className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm disabled:opacity-40"
//                 />
//               </div>
//             </div>

//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <div>
//                 <label className="block text-sm font-medium mb-1">
//                   Tags (comma-separated)
//                 </label>
//                 <input
//                   type="text"
//                   value={tags}
//                   onChange={(e) => setTags(e.target.value)}
//                   placeholder="react, vite, express, mongodb, tailwind"
//                   className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//                 />
//               </div>

//               <div>
//                 <label className="block text-sm font-medium mb-1">
//                   Built With (optional, comma-separated)
//                 </label>
//                 <input
//                   type="text"
//                   value={builtWithInput}
//                   onChange={(e) => setBuiltWithInput(e.target.value)}
//                   placeholder="React, Tailwind CSS, Stripe, MongoDB"
//                   className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//                 />
//               </div>
//             </div>

//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <div>
//                 <label className="block text-sm font-medium mb-1">
//                   Setup Commands (optional, one per line)
//                 </label>
//                 <textarea
//                   rows={2}
//                   value={setupCommandsInput}
//                   onChange={(e) => setSetupCommandsInput(e.target.value)}
//                   placeholder={"npm install\nnpm run dev"}
//                   className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono focus:outline-none focus:border-indigo-500"
//                 />
//               </div>

//               <div>
//                 <label className="block text-sm font-medium mb-1">
//                   Preview Thumbnail URL (optional)
//                 </label>
//                 <input
//                   type="url"
//                   value={thumbnailUrl}
//                   onChange={(e) => setThumbnailUrl(e.target.value)}
//                   placeholder="https://..."
//                   className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
//                 />
//               </div>
//             </div>

//             {errMsg && (
//               <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm space-y-2">
//                 <div>{errMsg}</div>
//                 {aiFixes.length > 0 && (
//                   <div className="pt-2 border-t border-red-500/20 text-red-200">
//                     <div className="font-medium flex items-center gap-1.5 mb-1">
//                       <Wrench className="w-4 h-4 shrink-0" />
//                       <span>AI Suggested Fixes:</span>
//                     </div>
//                     <ul className="list-disc pl-5 space-y-1 text-xs">
//                       {aiFixes.map((fix, idx) => (
//                         <li key={idx}>{fix}</li>
//                       ))}
//                     </ul>
//                   </div>
//                 )}
//               </div>
//             )}

//             {message && (
//               <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
//                 <CheckCircle2 className="w-4 h-4 shrink-0" />
//                 <span>{message}</span>
//               </div>
//             )}

//             {aiReview && (
//               <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-sm space-y-2.5">
//                 <div className="flex flex-wrap items-center justify-between gap-2">
//                   <div className="font-semibold text-indigo-200 flex items-center gap-2">
//                     <Sparkles className="w-4 h-4 shrink-0" />
//                     <span>AI Review Summary (Awaiting Admin Studio Permission)</span>
//                   </div>
//                   <div className="flex flex-wrap items-center gap-2">
//                     {aiReview.moderationDecision && (
//                       <span className="px-2.5 py-0.5 rounded-full text-xs bg-indigo-500/20 text-indigo-100 font-medium">
//                         {aiReview.moderationDecision}
//                       </span>
//                     )}
//                     {aiReview.status && (
//                       <span className="px-2.5 py-0.5 rounded-full text-xs bg-white/10 text-white/80 capitalize">
//                         Status: {String(aiReview.status).replace(/_/g, " ")}
//                       </span>
//                     )}
//                   </div>
//                 </div>

//                 {(accuracyScore !== null ||
//                   correctionRate !== null ||
//                   aiReview.studioPermissionRecommendation) && (
//                   <div className="flex flex-wrap gap-3 text-xs text-indigo-100">
//                     {accuracyScore !== null && (
//                       <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
//                         Accuracy: <strong>{accuracyScore}%</strong>
//                       </span>
//                     )}
//                     {correctionRate !== null && (
//                       <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
//                         Correction Rate: <strong>{correctionRate}%</strong>
//                       </span>
//                     )}
//                     {aiReview.studioPermissionRecommendation && (
//                       <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 capitalize">
//                         Admin Signal:{" "}
//                         <strong>
//                           {String(
//                             aiReview.studioPermissionRecommendation
//                           ).replace(/_/g, " ")}
//                         </strong>
//                       </span>
//                     )}
//                   </div>
//                 )}

//                 {aiReview.feedback && (
//                   <p className="text-white/80 text-xs">{aiReview.feedback}</p>
//                 )}

//                 {requiredCorrections.length > 0 && (
//                   <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs space-y-1">
//                     <div className="font-semibold text-amber-200 flex items-center gap-1.5">
//                       <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
//                       <span>Required Corrections:</span>
//                     </div>
//                     <ul className="list-disc pl-5 space-y-1 text-amber-100/90">
//                       {requiredCorrections.map((reqItem, idx) => (
//                         <li key={idx}>{reqItem}</li>
//                       ))}
//                     </ul>
//                   </div>
//                 )}

//                 {suggestions.length > 0 && (
//                   <div className="pt-1">
//                     <div className="text-xs font-medium text-indigo-200 mb-1">
//                       Suggested Modifications:
//                     </div>
//                     <ul className="list-disc pl-5 space-y-1 text-xs text-white/80">
//                       {suggestions.map((item, idx) => (
//                         <li key={idx}>{item}</li>
//                       ))}
//                     </ul>
//                   </div>
//                 )}

//                 {prioritizedRecommendations.length > 0 && (
//                   <div className="pt-1 space-y-1.5 text-xs">
//                     <div className="font-medium text-indigo-200">
//                       Prioritized Recommendations:
//                     </div>
//                     <div className="space-y-1.5">
//                       {prioritizedRecommendations.map((rec, idx) => (
//                         <div
//                           key={idx}
//                           className="p-2.5 rounded-lg bg-black/30 border border-white/10 space-y-0.5"
//                         >
//                           <div className="font-semibold text-white">
//                             {rec.title}{" "}
//                             <span className="font-normal text-indigo-200">
//                               [{rec.priority || rec.severity || "Medium"} •{" "}
//                               {rec.category || "General"} •{" "}
//                               {rec.complexity || "Medium"}]
//                             </span>
//                           </div>
//                           {rec.explanation && (
//                             <p className="text-white/75">{rec.explanation}</p>
//                           )}
//                           {rec.solution && (
//                             <p className="text-emerald-200/90">
//                               Fix: {rec.solution}
//                             </p>
//                           )}
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 )}

//                 {fullReportText && (
//                   <div className="pt-1 text-xs">
//                     <button
//                       type="button"
//                       onClick={() => setShowFullReport((prev) => !prev)}
//                       className="inline-flex items-center gap-1 text-indigo-200 hover:text-white font-medium cursor-pointer"
//                     >
//                       {showFullReport ? (
//                         <>
//                           <ChevronUp className="w-3.5 h-3.5" /> Hide Full Review
//                           Report
//                         </>
//                       ) : (
//                         <>
//                           <ChevronDown className="w-3.5 h-3.5" /> View Full
//                           Review Report
//                         </>
//                       )}
//                     </button>
//                     {showFullReport && (
//                       <pre className="mt-2 p-3 rounded-lg bg-black/50 border border-white/10 text-white/80 whitespace-pre-wrap font-sans overflow-x-auto max-h-80 overflow-y-auto">
//                         {fullReportText}
//                       </pre>
//                     )}
//                   </div>
//                 )}
//               </div>
//             )}

//             <button
//               type="submit"
//               disabled={submitting}
//               className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
//             >
//               {submitting
//                 ? "Publishing & Running AI Review..."
//                 : "Publish Listing"}
//             </button>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// }



import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  FolderGit2,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  Wrench,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";
import MarketplaceLayout from "../../components/MarketplaceLayout";

function extractAiFixes(err) {
  if (!err) return [];
  const rawFixes =
    err?.resolution?.fixes ||
    err?.error?.resolution?.fixes ||
    err?.data?.error?.resolution?.fixes ||
    err?.details?.resolution?.fixes ||
    [];
  return Array.isArray(rawFixes) ? rawFixes.map(String).filter(Boolean) : [];
}

function formatApiError(err) {
  if (!err) return "Something went wrong while publishing.";

  const fieldErrors =
    err?.details?.fieldErrors ||
    err?.error?.details?.fieldErrors ||
    err?.data?.error?.details?.fieldErrors;

  if (fieldErrors && typeof fieldErrors === "object") {
    const messages = Object.entries(fieldErrors).flatMap(([field, msgs]) =>
      Array.isArray(msgs)
        ? msgs.map((m) => `${field}: ${m}`)
        : msgs
        ? [`${field}: ${msgs}`]
        : []
    );
    if (messages.length > 0) {
      return messages.join(" • ");
    }
  }

  return (
    err?.error?.message ||
    err?.data?.error?.message ||
    err?.message ||
    "Failed to publish listing."
  );
}

function splitCommaOrLine(input) {
  return String(input || "")
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function PublishListingPage() {
  const navigate = useNavigate();
  const { inspectLocalArchive, publishFromLocal, publishFromStudio } =
    useMarketplace();

  const [mode, setMode] = useState("local"); // "local" | "studio"
  const [title, setTitle] = useState("");
  const [shortSummary, setShortSummary] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("saas");
  const [pricingType, setPricingType] = useState("free");
  const [price, setPrice] = useState("0");
  const [tags, setTags] = useState("");
  const [builtWithInput, setBuiltWithInput] = useState("");
  const [setupCommandsInput, setSetupCommandsInput] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [studioProjectId, setStudioProjectId] = useState("");
  const [zipFile, setZipFile] = useState(null);

  const [inspection, setInspection] = useState(null);
  const [aiReview, setAiReview] = useState(null);
  const [fullReportText, setFullReportText] = useState("");
  const [showFullReport, setShowFullReport] = useState(false);
  const [aiFixes, setAiFixes] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [errMsg, setErrMsg] = useState(null);

  const validateForm = (parsedTags) => {
    const trimmedTitle = title.trim();
    const trimmedSummary = shortSummary.trim();
    const trimmedDesc = description.trim();

    if (mode === "local" && !zipFile) {
      return "Please attach a .zip project bundle.";
    }
    if (mode === "studio" && !studioProjectId.trim()) {
      return "Please enter a VibeSite Studio Project ID.";
    }
    if (trimmedTitle.length < 3 || trimmedTitle.length > 140) {
      return `Title must be between 3 and 140 characters (currently ${trimmedTitle.length}).`;
    }
    if (trimmedSummary.length < 10 || trimmedSummary.length > 280) {
      return `Short Summary must be between 10 and 280 characters (currently ${trimmedSummary.length}).`;
    }
    if (trimmedDesc.length < 10 || trimmedDesc.length > 20000) {
      return `Description must be between 10 and 20,000 characters (currently ${trimmedDesc.length}).`;
    }
    if (
      pricingType === "paid" &&
      (Number.isNaN(Number(price)) || Number(price) < 0)
    ) {
      return "Price must be a valid non-negative number.";
    }
    if (parsedTags.length > 25) {
      return "You can add up to 25 tags.";
    }
    return null;
  };

  const handleInspect = async () => {
    if (!zipFile) {
      setErrMsg("Please select a .zip archive first.");
      return;
    }
    setSubmitting(true);
    setErrMsg(null);
    setAiFixes([]);
    setMessage(null);
    setAiReview(null);
    setFullReportText("");
    setShowFullReport(false);
    try {
      const res = await inspectLocalArchive(zipFile);
      setInspection(res);
      const ai =
        res?.aiMetadata ||
        res?.draftMetadata ||
        res?.metadata ||
        res?.aiSuggestion;
      if (ai) {
        if (!title && ai.title) setTitle(ai.title);
        if (!shortSummary && ai.shortSummary) setShortSummary(ai.shortSummary);
        if (!description && ai.description) setDescription(ai.description);
        if (!tags && Array.isArray(ai.tags)) setTags(ai.tags.join(", "));
        if (!tags && Array.isArray(ai.techStack)) setTags(ai.techStack.join(", "));
        if (!builtWithInput && Array.isArray(ai.builtWith)) {
          setBuiltWithInput(ai.builtWith.join(", "));
        }
        if (!setupCommandsInput && Array.isArray(ai.setupCommands)) {
          setSetupCommandsInput(ai.setupCommands.join("\n"));
        }
      }
      setMessage("Archive inspected successfully.");
    } catch (err) {
      setErrMsg(formatApiError(err));
      setAiFixes(extractAiFixes(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrMsg(null);
    setAiFixes([]);
    setMessage(null);
    setAiReview(null);
    setFullReportText("");
    setShowFullReport(false);

    const parsedTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const clientError = validateForm(parsedTags);
    if (clientError) {
      setErrMsg(clientError);
      setSubmitting(false);
      return;
    }

    const numericPrice = pricingType === "free" ? 0 : Number(price || 0);
    const parsedBuiltWith = splitCommaOrLine(builtWithInput);
    const parsedSetupCommands = splitCommaOrLine(setupCommandsInput);
    const cleanThumbnail = thumbnailUrl.trim();

    try {
      let response;
      if (mode === "local") {
        const fd = new FormData();
        fd.append("archive", zipFile);
        fd.append("title", title.trim());
        fd.append("shortSummary", shortSummary.trim());
        fd.append("description", description.trim());
        fd.append("category", category);
        fd.append("pricingType", pricingType);
        fd.append("price", String(numericPrice));
        fd.append("priceAmount", String(numericPrice));
        fd.append("tags", JSON.stringify(parsedTags));
        if (parsedBuiltWith.length > 0) {
          fd.append("builtWith", JSON.stringify(parsedBuiltWith));
        }
        if (parsedSetupCommands.length > 0) {
          fd.append("setupCommands", JSON.stringify(parsedSetupCommands));
        }
        if (cleanThumbnail) {
          fd.append("thumbnailUrl", cleanThumbnail);
        }

        response = await publishFromLocal(fd);
      } else {
        response = await publishFromStudio({
          studioProjectId: studioProjectId.trim(),
          title: title.trim(),
          shortSummary: shortSummary.trim(),
          description: description.trim(),
          category,
          pricingType,
          price: numericPrice,
          priceAmount: numericPrice,
          tags: parsedTags,
          ...(parsedBuiltWith.length > 0 ? { builtWith: parsedBuiltWith } : {}),
          ...(parsedSetupCommands.length > 0
            ? { setupCommands: parsedSetupCommands }
            : {}),
          ...(cleanThumbnail ? { thumbnailUrl: cleanThumbnail } : {}),
        });
      }

      const review =
        response?.aiReview ||
        response?.data?.aiReview ||
        response?.listing?.moderation?.aiReview ||
        null;
      const report =
        typeof response?.aiReview?.report === "string"
          ? response.aiReview.report
          : typeof response?.listing?.moderation?.fullReport === "string"
          ? response.listing.moderation.fullReport
          : "";

      setAiReview(review);
      setFullReportText(report);

      setMessage(
        "AI review completed with suggestions & metrics! Sent for Admin review to grant VibeSite Studio permission. Redirecting..."
      );
      setTimeout(() => navigate("/marketplace/seller"), 2200);
    } catch (err) {
      setErrMsg(formatApiError(err));
      setAiFixes(extractAiFixes(err));
    } finally {
      setSubmitting(false);
    }
  };

  const suggestions = Array.isArray(aiReview?.suggestions || aiReview?.fixes)
    ? aiReview.suggestions || aiReview.fixes
    : [];

  const requiredCorrections = Array.isArray(aiReview?.requiredCorrections)
    ? aiReview.requiredCorrections
    : [];

  const prioritizedRecommendations = Array.isArray(
    aiReview?.prioritizedRecommendations
  )
    ? aiReview.prioritizedRecommendations
    : [];

  const accuracyScore =
    aiReview?.accuracyScore ??
    (aiReview?.correctionRate !== undefined
      ? Math.max(0, 100 - Number(aiReview.correctionRate))
      : null);

  const correctionRate =
    aiReview?.correctionRate ??
    (accuracyScore !== null ? Math.max(0, 100 - Number(accuracyScore)) : null);

  return (
    <MarketplaceLayout page="publish">
      <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
        <div className="max-w-3xl mx-auto space-y-6">
          <button
            onClick={() => navigate("/marketplace")}
            className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Marketplace
          </button>

          <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Publish a Marketplace Project</h1>
              <p className="text-sm text-white/60 mt-1">
                AI analyzes accuracy, correction rate, and suggestions first; an admin grants final VibeSite Studio upload permission.
              </p>
            </div>

            {/* Source Switcher */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setMode("local")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                  mode === "local"
                    ? "bg-indigo-600 text-white"
                    : "bg-white/10 text-white/70"
                }`}
              >
                <Upload className="w-4 h-4" /> Local .ZIP Bundle
              </button>
              <button
                type="button"
                onClick={() => setMode("studio")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                  mode === "studio"
                    ? "bg-indigo-600 text-white"
                    : "bg-white/10 text-white/70"
                }`}
              >
                <FolderGit2 className="w-4 h-4" /> From VibeSite Studio
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "local" ? (
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
                  <label className="block text-sm font-medium">
                    Project Archive (.zip)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="file"
                      accept=".zip,application/zip"
                      onChange={(e) => setZipFile(e.target.files?.[0] || null)}
                      className="flex-1 text-sm text-white/80 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-white/10 file:text-white hover:file:bg-white/20"
                    />
                    <button
                      type="button"
                      disabled={submitting || !zipFile}
                      onClick={handleInspect}
                      className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-50 text-sm font-medium cursor-pointer"
                    >
                      Inspect & AI Draft
                    </button>
                  </div>

                  {inspection && (
                    <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 text-xs space-y-1 text-white/75">
                      <div>
                        Detected Framework:{" "}
                        <strong className="text-indigo-300">
                          {inspection.detectedFramework ||
                            inspection.framework ||
                            "Unknown"}
                        </strong>
                      </div>
                      {(inspection.warnings || inspection.findings || []).length >
                        0 && (
                        <div className="text-amber-300 flex items-center gap-1.5 pt-1">
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span>
                            {(inspection.warnings || inspection.findings).join(
                              " • "
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    VibeSite Studio Project ID
                  </label>
                  <input
                    type="text"
                    value={studioProjectId}
                    onChange={(e) => setStudioProjectId(e.target.value)}
                    placeholder="Enter your project ID"
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium">Title</label>
                  <span className="text-xs text-white/50">
                    Min 3 chars ({title.trim().length}/140)
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., SaaS Starter Kit with Auth & Billing"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium">
                    Short Summary
                  </label>
                  <span className="text-xs text-white/50">
                    Min 10 chars ({shortSummary.trim().length}/280)
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={280}
                  value={shortSummary}
                  onChange={(e) => setShortSummary(e.target.value)}
                  placeholder="At least 10 characters — one-line pitch for catalog cards"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium">Description</label>
                  <span className="text-xs text-white/50">
                    Min 10 chars ({description.trim().length}/20000)
                  </span>
                </div>
                <textarea
                  rows={4}
                  maxLength={20000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="At least 10 characters — describe setup instructions, included modules, and architecture..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
                  >
                    <option value="saas" className="bg-[#0b0b0f]">SaaS</option>
                    <option value="dashboards" className="bg-[#0b0b0f]">Dashboards</option>
                    <option value="ecommerce" className="bg-[#0b0b0f]">E-Commerce</option>
                    <option value="websites" className="bg-[#0b0b0f]">Websites</option>
                    <option value="mern" className="bg-[#0b0b0f]">MERN</option>
                    <option value="nextjs" className="bg-[#0b0b0f]">Next.js</option>
                    <option value="other" className="bg-[#0b0b0f]">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Pricing</label>
                  <select
                    value={pricingType}
                    onChange={(e) => setPricingType(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm"
                  >
                    <option value="free" className="bg-[#0b0b0f]">Free</option>
                    <option value="paid" className="bg-[#0b0b0f]">Paid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={pricingType === "free"}
                    value={pricingType === "free" ? 0 : price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm disabled:opacity-40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="react, vite, express, mongodb, tailwind"
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Built With (optional, comma-separated)
                  </label>
                  <input
                    type="text"
                    value={builtWithInput}
                    onChange={(e) => setBuiltWithInput(e.target.value)}
                    placeholder="React, Tailwind CSS, Stripe, MongoDB"
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Setup Commands (optional, one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={setupCommandsInput}
                    onChange={(e) => setSetupCommandsInput(e.target.value)}
                    placeholder={"npm install\nnpm run dev"}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Preview Thumbnail URL (optional)
                  </label>
                  <input
                    type="url"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {errMsg && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm space-y-2">
                  <div>{errMsg}</div>
                  {aiFixes.length > 0 && (
                    <div className="pt-2 border-t border-red-500/20 text-red-200">
                      <div className="font-medium flex items-center gap-1.5 mb-1">
                        <Wrench className="w-4 h-4 shrink-0" />
                        <span>AI Suggested Fixes:</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-xs">
                        {aiFixes.map((fix, idx) => (
                          <li key={idx}>{fix}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {message && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              {aiReview && (
                <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-sm space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-indigo-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>AI Review Summary (Awaiting Admin Studio Permission)</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {aiReview.moderationDecision && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs bg-indigo-500/20 text-indigo-100 font-medium">
                          {aiReview.moderationDecision}
                        </span>
                      )}
                      {aiReview.status && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs bg-white/10 text-white/80 capitalize">
                          Status: {String(aiReview.status).replace(/_/g, " ")}
                        </span>
                      )}
                    </div>
                  </div>

                  {(accuracyScore !== null ||
                    correctionRate !== null ||
                    aiReview.studioPermissionRecommendation) && (
                    <div className="flex flex-wrap gap-3 text-xs text-indigo-100">
                      {accuracyScore !== null && (
                        <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
                          Accuracy: <strong>{accuracyScore}%</strong>
                        </span>
                      )}
                      {correctionRate !== null && (
                        <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
                          Correction Rate: <strong>{correctionRate}%</strong>
                        </span>
                      )}
                      {aiReview.studioPermissionRecommendation && (
                        <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 capitalize">
                          Admin Signal:{" "}
                          <strong>
                            {String(
                              aiReview.studioPermissionRecommendation
                            ).replace(/_/g, " ")}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}

                  {aiReview.feedback && (
                    <p className="text-white/80 text-xs">{aiReview.feedback}</p>
                  )}

                  {requiredCorrections.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs space-y-1">
                      <div className="font-semibold text-amber-200 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Required Corrections:</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-amber-100/90">
                        {requiredCorrections.map((reqItem, idx) => (
                          <li key={idx}>{reqItem}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {suggestions.length > 0 && (
                    <div className="pt-1">
                      <div className="text-xs font-medium text-indigo-200 mb-1">
                        Suggested Modifications:
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-xs text-white/80">
                        {suggestions.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {prioritizedRecommendations.length > 0 && (
                    <div className="pt-1 space-y-1.5 text-xs">
                      <div className="font-medium text-indigo-200">
                        Prioritized Recommendations:
                      </div>
                      <div className="space-y-1.5">
                        {prioritizedRecommendations.map((rec, idx) => (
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
                              <p className="text-white/75">{rec.explanation}</p>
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

                  {fullReportText && (
                    <div className="pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setShowFullReport((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-indigo-200 hover:text-white font-medium cursor-pointer"
                      >
                        {showFullReport ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" /> Hide Full Review
                            Report
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" /> View Full
                            Review Report
                          </>
                        )}
                      </button>
                      {showFullReport && (
                        <pre className="mt-2 p-3 rounded-lg bg-black/50 border border-white/10 text-white/80 whitespace-pre-wrap font-sans overflow-x-auto max-h-80 overflow-y-auto">
                          {fullReportText}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer"
              >
                {submitting
                  ? "Publishing & Running AI Review..."
                  : "Publish Listing"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </MarketplaceLayout>
  );
}
