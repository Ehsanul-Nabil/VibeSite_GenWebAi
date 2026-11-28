// import React, { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   ArrowLeft,
//   Download,
//   ExternalLink,
//   KeyRound,
//   Layers,
//   Terminal,
// } from "lucide-react";
// import api from "../../api/api";
// import { useMarketplace } from "../../context/MarketplaceContext";

// function formatAmount(amountPaid, currency = "USD") {
//   const num = Number(amountPaid ?? 0);
//   if (num <= 0) return "Free Claim";
//   const prefix = currency === "USD" ? "$" : `${currency} `;
//   return `${prefix}${num.toFixed(num % 1 === 0 ? 0 : 2)}`;
// }

// function extractFilenameFromDisposition(headerValue, fallbackName) {
//   if (!headerValue || typeof headerValue !== "string") return fallbackName;
//   const match = headerValue.match(/filename="?([^";\n]+)"?/i);
//   return match?.[1]?.trim() || fallbackName;
// }

// export default function PurchasesPage() {
//   const navigate = useNavigate();
//   const {
//     purchases,
//     loading,
//     error,
//     fetchMyPurchases,
//     openInStudio,
//   } = useMarketplace();
//   const [statusMsg, setStatusMsg] = useState(null);
//   const [busyId, setBusyId] = useState(null);
//   const [expandedSetupId, setExpandedSetupId] = useState(null);

//   useEffect(() => {
//     fetchMyPurchases().catch(() => {});
//   }, [fetchMyPurchases]);

//   const handleDownload = async (purchaseOrListingId, actionKey, fallbackSlug = "bundle") => {
//     setBusyId(actionKey);
//     setStatusMsg(null);
//     try {
//       const res = await api.get(
//         `/api/marketplace/downloads/${encodeURIComponent(purchaseOrListingId)}`,
//         { responseType: "blob" }
//       );

//       const contentType = String(res?.headers?.["content-type"] || "");
//       if (contentType.includes("application/json")) {
//         const text = await res.data.text();
//         const parsed = JSON.parse(text || "{}");
//         throw new Error(
//           parsed?.error?.message || parsed?.message || "Unable to download bundle"
//         );
//       }

//       const fallbackFile = `${String(fallbackSlug || "bundle")
//         .replace(/[^a-zA-Z0-9_-]/g, "-")}.zip`;
//       const fileName = extractFilenameFromDisposition(
//         res?.headers?.["content-disposition"],
//         fallbackFile
//       );

//       const blob =
//         res.data instanceof Blob
//           ? res.data
//           : new Blob([res.data], { type: "application/zip" });
//       const blobUrl = URL.createObjectURL(blob);
//       const link = document.createElement("a");
//       link.href = blobUrl;
//       link.download = fileName;
//       document.body.appendChild(link);
//       link.click();
//       link.remove();
//       setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

//       setStatusMsg(`Downloaded ${fileName}.`);
//     } catch (err) {
//       if (err?.response?.data instanceof Blob) {
//         try {
//           const text = await err.response.data.text();
//           const parsed = JSON.parse(text);
//           setStatusMsg(
//             parsed?.error?.message || parsed?.message || err.message
//           );
//           return;
//         } catch {
//           // Fall through to standard error message
//         }
//       }
//       setStatusMsg(err?.response?.data?.error?.message || err.message);
//     } finally {
//       setBusyId(null);
//     }
//   };


//  const handleOpenStudio = async (purchaseOrListingId, actionKey) => {
//     setBusyId(actionKey);
//     setStatusMsg(null);
//     try {
//       const res = await openInStudio(purchaseOrListingId);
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
//         setStatusMsg("Opened in VibeSite Studio.");
//       }
//     } catch (err) {
//       setStatusMsg(err.message);
//     } finally {
//       setBusyId(null);
//     }
//   };


//   return (
//     <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
//       <div className="max-w-5xl mx-auto space-y-6">
//         <button
//           onClick={() => navigate("/marketplace")}
//           className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
//         >
//           <ArrowLeft className="w-4 h-4" /> Back to Marketplace
//         </button>

//         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
//           <div>
//             <h1 className="text-3xl font-bold">My Purchases & Licences</h1>
//             <p className="text-sm text-white/60">
//               Access your claimed and purchased projects, licence keys, setup steps, and Studio handoff.
//             </p>
//           </div>
//           <span className="text-xs text-white/50">
//             {purchases.length} {purchases.length === 1 ? "project" : "projects"}
//           </span>
//         </div>

//         {statusMsg && (
//           <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-sm">
//             {statusMsg}
//           </div>
//         )}

//         {error && (
//           <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
//             {error}
//           </div>
//         )}

//         {loading ? (
//           <div className="space-y-4">
//             {[1, 2].map((n) => (
//               <div
//                 key={n}
//                 className="h-36 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse"
//               />
//             ))}
//           </div>
//         ) : purchases.length === 0 ? (
//           <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/10 text-center space-y-3">
//             <p className="text-white/60">
//               You haven&apos;t claimed or purchased any marketplace projects yet.
//             </p>
//             <button
//               onClick={() => navigate("/marketplace")}
//               className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold cursor-pointer"
//             >
//               Browse Marketplace
//             </button>
//           </div>
//         ) : (
//           <div className="space-y-4">
//             {purchases.map((p) => {
//               const populatedListing =
//                 p.listingId && typeof p.listingId === "object"
//                   ? p.listingId
//                   : p.listing && typeof p.listing === "object"
//                   ? p.listing
//                   : null;
//               const listingIdStr =
//                 populatedListing?._id ||
//                 (typeof p.listingId === "string" ? p.listingId : null) ||
//                 p._id;
//               const slugOrId = populatedListing?.slug || listingIdStr;
//               const title =
//                 populatedListing?.title ||
//                 p.listingTitle ||
//                 "Marketplace Project";
//               const licenceKey = p.licenceKey || p.licenseKey;
//               const licenceType = p.licenceType || populatedListing?.licenceType;
//               const versionLabel =
//                 p.versionId && typeof p.versionId === "object"
//                   ? p.versionId.version
//                   : p.version || null;
//               const setupCommands = Array.isArray(populatedListing?.setupCommands)
//                 ? populatedListing.setupCommands.filter(Boolean)
//                 : [];
//               const setupNotes =
//                 populatedListing?.setupInstructionsMd ||
//                 populatedListing?.readmeMd ||
//                 "";
//               const hasSetup = setupCommands.length > 0 || Boolean(setupNotes);
//               const isExpanded = expandedSetupId === p._id;
//               const isBusy = busyId === p._id;

//               return (
//                 <div
//                   key={p._id}
//                   className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
//                 >
//                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
//                     <div className="space-y-2">
//                       <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
//                         <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 font-medium">
//                           {populatedListing?.detectedFramework ||
//                             populatedListing?.category ||
//                             "Project"}
//                         </span>
//                         {versionLabel && <span>v{versionLabel}</span>}
//                         <span>
//                           {formatAmount(p.amountPaid, p.currency)}
//                         </span>
//                         {licenceType && (
//                           <span className="capitalize">• {licenceType}</span>
//                         )}
//                       </div>

//                       <button
//                         type="button"
//                         onClick={() =>
//                           navigate(`/marketplace/listings/${slugOrId}`)
//                         }
//                         className="text-lg font-bold hover:text-indigo-300 transition text-left cursor-pointer"
//                       >
//                         {title}
//                       </button>

//                       {populatedListing?.shortSummary && (
//                         <p className="text-sm text-white/60 line-clamp-1">
//                           {populatedListing.shortSummary}
//                         </p>
//                       )}

//                       {licenceKey && (
//                         <div className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-indigo-300">
//                           <KeyRound className="w-3.5 h-3.5" /> {licenceKey}
//                         </div>
//                       )}
//                     </div>

//                     <div className="flex flex-wrap gap-3">
//                       <button
//                         disabled={isBusy}
//                         onClick={() => handleOpenStudio(listingIdStr, p._id)}
//                         className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-50 text-xs font-semibold cursor-pointer"
//                       >
//                         <ExternalLink className="w-3.5 h-3.5" /> Open in Studio
//                       </button>
//                       <button
//                         disabled={isBusy}
//                         onClick={() =>
//                           handleDownload(
//                             p._id,
//                             p._id,
//                             populatedListing?.slug || title
//                           )
//                         }
//                         className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-medium cursor-pointer"
//                       >
//                         <Download className="w-3.5 h-3.5" /> Download
//                       </button>
//                       {hasSetup && (
//                         <button
//                           type="button"
//                           onClick={() =>
//                             setExpandedSetupId(isExpanded ? null : p._id)
//                           }
//                           className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-white/80 cursor-pointer"
//                         >
//                           <Terminal className="w-3.5 h-3.5" />
//                           {isExpanded ? "Hide Setup" : "Setup"}
//                         </button>
//                       )}
//                     </div>
//                   </div>

//                   {isExpanded && hasSetup && (
//                     <div className="pt-4 border-t border-white/10 space-y-3 text-xs">
//                       {setupCommands.length > 0 && (
//                         <div>
//                           <div className="font-semibold text-white/80 flex items-center gap-1.5 mb-1.5">
//                             <Layers className="w-3.5 h-3.5 text-emerald-400" />
//                             Setup Commands
//                           </div>
//                           <pre className="p-3 rounded-xl bg-black/50 border border-white/10 text-emerald-200 font-mono overflow-x-auto">
//                             {setupCommands.join("\n")}
//                           </pre>
//                         </div>
//                       )}
//                       {setupNotes && (
//                         <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 text-white/70 whitespace-pre-wrap">
//                           {setupNotes}
//                         </div>
//                       )}
//                     </div>
//                   )}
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
  Download,
  ExternalLink,
  KeyRound,
  Layers,
  Terminal,
} from "lucide-react";
import api from "../../api/api";
import { useMarketplace } from "../../context/MarketplaceContext";
import MarketplaceLayout from "../../components/MarketplaceLayout";

function formatAmount(amountPaid, currency = "USD") {
  const num = Number(amountPaid ?? 0);
  if (num <= 0) return "Free Claim";
  const prefix = currency === "USD" ? "$" : `${currency} `;
  return `${prefix}${num.toFixed(num % 1 === 0 ? 0 : 2)}`;
}

function extractFilenameFromDisposition(headerValue, fallbackName) {
  if (!headerValue || typeof headerValue !== "string") return fallbackName;
  const match = headerValue.match(/filename="?([^";\n]+)"?/i);
  return match?.[1]?.trim() || fallbackName;
}

export default function PurchasesPage() {
  const navigate = useNavigate();
  const {
    purchases,
    loading,
    error,
    fetchMyPurchases,
    openInStudio,
  } = useMarketplace();
  const [statusMsg, setStatusMsg] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [expandedSetupId, setExpandedSetupId] = useState(null);

  useEffect(() => {
    fetchMyPurchases().catch(() => {});
  }, [fetchMyPurchases]);

  const handleDownload = async (purchaseOrListingId, actionKey, fallbackSlug = "bundle") => {
    setBusyId(actionKey);
    setStatusMsg(null);
    try {
      const res = await api.get(
        `/api/marketplace/downloads/${encodeURIComponent(purchaseOrListingId)}`,
        { responseType: "blob" }
      );

      const contentType = String(res?.headers?.["content-type"] || "");
      if (contentType.includes("application/json")) {
        const text = await res.data.text();
        const parsed = JSON.parse(text || "{}");
        throw new Error(
          parsed?.error?.message || parsed?.message || "Unable to download bundle"
        );
      }

      const fallbackFile = `${String(fallbackSlug || "bundle")
        .replace(/[^a-zA-Z0-9_-]/g, "-")}.zip`;
      const fileName = extractFilenameFromDisposition(
        res?.headers?.["content-disposition"],
        fallbackFile
      );

      const blob =
        res.data instanceof Blob
          ? res.data
          : new Blob([res.data], { type: "application/zip" });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      setStatusMsg(`Downloaded ${fileName}.`);
    } catch (err) {
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          setStatusMsg(
            parsed?.error?.message || parsed?.message || err.message
          );
          return;
        } catch {
          // Fall through to standard error message
        }
      }
      setStatusMsg(err?.response?.data?.error?.message || err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenStudio = async (purchaseOrListingId, actionKey) => {
    setBusyId(actionKey);
    setStatusMsg(null);
    try {
      const res = await openInStudio(purchaseOrListingId);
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
        setStatusMsg("Opened in VibeSite Studio.");
      }
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <MarketplaceLayout page="purchases">
      <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
        <div className="max-w-5xl mx-auto space-y-6">
          <button
            onClick={() => navigate("/marketplace")}
            className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Marketplace
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h1 className="text-3xl font-bold">My Purchases & Licences</h1>
              <p className="text-sm text-white/60">
                Access your claimed and purchased projects, licence keys, setup steps, and Studio handoff.
              </p>
            </div>
            <span className="text-xs text-white/50">
              {purchases.length} {purchases.length === 1 ? "project" : "projects"}
            </span>
          </div>

          {statusMsg && (
            <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-sm">
              {statusMsg}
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
                  className="h-36 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : purchases.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/10 text-center space-y-3">
              <p className="text-white/60">
                You haven&apos;t claimed or purchased any marketplace projects yet.
              </p>
              <button
                onClick={() => navigate("/marketplace")}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold cursor-pointer"
              >
                Browse Marketplace
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {purchases.map((p) => {
                const populatedListing =
                  p.listingId && typeof p.listingId === "object"
                    ? p.listingId
                    : p.listing && typeof p.listing === "object"
                    ? p.listing
                    : null;
                const listingIdStr =
                  populatedListing?._id ||
                  (typeof p.listingId === "string" ? p.listingId : null) ||
                  p._id;
                const slugOrId = populatedListing?.slug || listingIdStr;
                const title =
                  populatedListing?.title ||
                  p.listingTitle ||
                  "Marketplace Project";
                const licenceKey = p.licenceKey || p.licenseKey;
                const licenceType = p.licenceType || populatedListing?.licenceType;
                const versionLabel =
                  p.versionId && typeof p.versionId === "object"
                    ? p.versionId.version
                    : p.version || null;
                const setupCommands = Array.isArray(populatedListing?.setupCommands)
                  ? populatedListing.setupCommands.filter(Boolean)
                  : [];
                const setupNotes =
                  populatedListing?.setupInstructionsMd ||
                  populatedListing?.readmeMd ||
                  "";
                const hasSetup = setupCommands.length > 0 || Boolean(setupNotes);
                const isExpanded = expandedSetupId === p._id;
                const isBusy = busyId === p._id;

                return (
                  <div
                    key={p._id}
                    className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 font-medium">
                            {populatedListing?.detectedFramework ||
                              populatedListing?.category ||
                              "Project"}
                          </span>
                          {versionLabel && <span>v{versionLabel}</span>}
                          <span>
                            {formatAmount(p.amountPaid, p.currency)}
                          </span>
                          {licenceType && (
                            <span className="capitalize">• {licenceType}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/marketplace/listings/${slugOrId}`)
                          }
                          className="text-lg font-bold hover:text-indigo-300 transition text-left cursor-pointer"
                        >
                          {title}
                        </button>

                        {populatedListing?.shortSummary && (
                          <p className="text-sm text-white/60 line-clamp-1">
                            {populatedListing.shortSummary}
                          </p>
                        )}

                        {licenceKey && (
                          <div className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-indigo-300">
                            <KeyRound className="w-3.5 h-3.5" /> {licenceKey}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          disabled={isBusy}
                          onClick={() => handleOpenStudio(listingIdStr, p._id)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-50 text-xs font-semibold cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open in Studio
                        </button>
                        <button
                          disabled={isBusy}
                          onClick={() =>
                            handleDownload(
                              p._id,
                              p._id,
                              populatedListing?.slug || title
                            )
                          }
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-medium cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </button>
                        {hasSetup && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSetupId(isExpanded ? null : p._id)
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-white/80 cursor-pointer"
                          >
                            <Terminal className="w-3.5 h-3.5" />
                            {isExpanded ? "Hide Setup" : "Setup"}
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && hasSetup && (
                      <div className="pt-4 border-t border-white/10 space-y-3 text-xs">
                        {setupCommands.length > 0 && (
                          <div>
                            <div className="font-semibold text-white/80 flex items-center gap-1.5 mb-1.5">
                              <Layers className="w-3.5 h-3.5 text-emerald-400" />
                              Setup Commands
                            </div>
                            <pre className="p-3 rounded-xl bg-black/50 border border-white/10 text-emerald-200 font-mono overflow-x-auto">
                              {setupCommands.join("\n")}
                            </pre>
                          </div>
                        )}
                        {setupNotes && (
                          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 text-white/70 whitespace-pre-wrap">
                            {setupNotes}
                          </div>
                        )}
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