// import React, { useEffect, useMemo, useState } from "react";
// import { useNavigate, useParams, useSearchParams } from "react-router-dom";
// import { SandpackProvider, SandpackPreview } from "@codesandbox/sandpack-react";
// import {
//   ArrowLeft,
//   ExternalLink,
//   Globe,
//   Code2,
//   Loader2,
//   RefreshCw,
// } from "lucide-react";
// import api from "../../api/api";

// const GATEWAY_URL =
//   import.meta.env.VITE_SERVER_URL ||
//   import.meta.env.VITE_GATEWAY_URL ||
//   "http://localhost:3000";

// function findAppCandidate(mappedFiles) {
//   const candidates = [
//     "/src/App.jsx",
//     "/src/App.js",
//     "/src/App.tsx",
//     "/src/App.ts",
//     "/App.jsx",
//     "/App.js",
//     "/App.tsx",
//     "/App.ts",
//   ];
//   for (const candidate of candidates) {
//     if (mappedFiles[candidate]) return candidate;
//   }
//   return null;
// }

// function buildAppBridge(appCandidate) {
//   const rel = appCandidate.startsWith("/") ? `.${appCandidate}` : appCandidate;
//   return `import * as AppMod from "${rel}";

// const ResolvedApp = AppMod.default || AppMod.App;

// export default function AppBridge(props) {
//   if (!ResolvedApp) {
//     return (
//       <div style={{ padding: 24, fontFamily: "sans-serif" }}>
//         Could not find a default or App export in {rel}
//       </div>
//     );
//   }
//   return <ResolvedApp {...props} />;
// }
// `;
// }

// function buildSandpackConfig(projectData, projectId) {
//   const rawFiles = projectData?.files || {};
//   const mapped = {
//     "/public/index.html": `<!DOCTYPE html>
// <html lang="en">
//   <head>
//     <meta charset="UTF-8" />
//     <meta name="viewport" content="width=device-width, initial-scale=1.0" />
//     <script src="https://cdn.tailwindcss.com"></script>
//     <script>window.__VIBESITE_API_BASE__ = "${GATEWAY_URL}/runtime/${projectId || ""}";</script>
//   </head>
//   <body><div id="root"></div></body>
// </html>`,
//   };

//   const hasClientPrefix = Object.keys(rawFiles).some((p) =>
//     p.startsWith("/client/")
//   );
//   let deps = {};

//   for (const [path, entry] of Object.entries(rawFiles)) {
//     if (path.startsWith("/server/")) continue;
//     const content = typeof entry === "string" ? entry : entry?.content || "";
//     const spPath = hasClientPrefix ? path.replace(/^\/client/, "") : path;

//     if (spPath === "/package.json") {
//       try {
//         deps = JSON.parse(content).dependencies || {};
//       } catch {
//         // ignore invalid package.json
//       }
//       continue;
//     }

//     if (spPath && spPath !== "/public/index.html" && spPath !== "/index.html") {
//       mapped[spPath] = content;
//     }
//   }

//   let activeEntry = "/App.js";
//   const appCandidate = findAppCandidate(mapped);
//   if (!mapped["/App.js"] && appCandidate) {
//     mapped["/App.js"] = buildAppBridge(appCandidate);
//     activeEntry = appCandidate;
//   } else if (mapped["/src/App.jsx"]) {
//     activeEntry = "/src/App.jsx";
//   } else if (mapped["/src/App.js"]) {
//     activeEntry = "/src/App.js";
//   }

//   return {
//     sandpackFiles: mapped,
//     sandpackDeps: deps,
//     sandpackActiveFile: activeEntry,
//     hasSourceFiles: Object.keys(rawFiles).length > 0,
//   };
// }

// export default function MarketplacePreviewPage() {
//   const { idOrSlug } = useParams();
//   const [searchParams] = useSearchParams();
//   const navigate = useNavigate();

//   const [listing, setListing] = useState(null);
//   const [studioProject, setStudioProject] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [reloadKey, setReloadKey] = useState(0);

//   const queryDemoUrl = (searchParams.get("demoUrl") || "").trim();

//   useEffect(() => {
//     let active = true;

//     async function loadPreviewData() {
//       if (!idOrSlug) return;
//       setLoading(true);
//       setError("");
//       setListing(null);
//       setStudioProject(null);

//       try {
//         const { data } = await api.get(
//           `${GATEWAY_URL}/api/marketplace/listings/${encodeURIComponent(idOrSlug)}`
//         );
//         if (!active) return;

//         const fetchedListing = data?.listing || data || null;
//         setListing(fetchedListing);

//         const hasDemo = Boolean(
//           queryDemoUrl ||
//             fetchedListing?.demoUrl?.trim() ||
//             fetchedListing?.previewUrl?.trim() ||
//             fetchedListing?.liveUrl?.trim()
//         );

//         if (!hasDemo) {
//           const studioId =
//             fetchedListing?.sourceStudioProjectId ||
//             (fetchedListing?.files ? fetchedListing._id : null);

//           if (fetchedListing?.files && Object.keys(fetchedListing.files).length > 0) {
//             setStudioProject({
//               name: fetchedListing.title,
//               files: fetchedListing.files,
//             });
//           } else if (studioId) {
//             try {
//               const { data: pubData } = await api.get(
//                 `${GATEWAY_URL}/api/projects/public/${encodeURIComponent(studioId)}`
//               );
//               if (!active) return;
//               setStudioProject(pubData?.project || pubData || null);
//             } catch {
//               // No public Studio files available; fallback UI will handle cleanly
//             }
//           }
//         }
//       } catch (err) {
//         if (!active) return;
//         setError(
//           err?.response?.data?.error?.message ||
//             err?.response?.data?.error ||
//             err?.message ||
//             "Failed to load preview."
//         );
//       } finally {
//         if (active) setLoading(false);
//       }
//     }

//     loadPreviewData();
//     return () => {
//       active = false;
//     };
//   }, [idOrSlug, queryDemoUrl]);

//   const demoUrl =
//     queryDemoUrl ||
//     listing?.demoUrl?.trim() ||
//     listing?.previewUrl?.trim() ||
//     listing?.liveUrl?.trim() ||
//     "";

//   const studioProjectId =
//     listing?.sourceStudioProjectId || studioProject?._id || idOrSlug;

//   const { sandpackFiles, sandpackDeps, sandpackActiveFile, hasSourceFiles } =
//     useMemo(
//       () => buildSandpackConfig(studioProject, studioProjectId),
//       [studioProject, studioProjectId]
//     );

//   const listingPath = listing?.slug
//     ? `/marketplace/listings/${listing.slug}`
//     : `/marketplace/listings/${idOrSlug || ""}`;

//   return (
//     <div className="min-h-screen h-screen flex flex-col bg-[#06060a] text-white overflow-hidden">
//       {/* Top Preview Bar */}
//       <header className="h-14 px-4 border-b border-white/10 bg-[#0b0b12] flex items-center justify-between gap-4 shrink-0">
//         <div className="flex items-center gap-3 min-w-0">
//           <button
//             type="button"
//             onClick={() => navigate(listingPath || "/marketplace")}
//             className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-white/85 cursor-pointer"
//           >
//             <ArrowLeft className="w-3.5 h-3.5" />
//             <span>Back to Listing</span>
//           </button>

//           <div className="min-w-0">
//             <div className="text-sm font-semibold truncate">
//               {listing?.title || "Website Preview"}
//             </div>
//             <div className="text-[11px] text-white/50 flex items-center gap-1.5 truncate">
//               {demoUrl ? (
//                 <>
//                   <Globe className="w-3 h-3 text-indigo-400 shrink-0" />
//                   <span className="truncate">{demoUrl}</span>
//                 </>
//               ) : (
//                 <>
//                   <Code2 className="w-3 h-3 text-emerald-400 shrink-0" />
//                   <span>Sandpack Live Preview</span>
//                 </>
//               )}
//             </div>
//           </div>
//         </div>

//         <div className="flex items-center gap-2 shrink-0">
//           <button
//             type="button"
//             onClick={() => setReloadKey((k) => k + 1)}
//             className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-white/80 cursor-pointer"
//           >
//             <RefreshCw className="w-3.5 h-3.5" />
//             <span>Reload</span>
//           </button>

//           {demoUrl && (
//             <a
//               href={demoUrl}
//               target="_blank"
//               rel="noreferrer"
//               className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white"
//             >
//               <span>Open Demo URL</span>
//               <ExternalLink className="w-3.5 h-3.5" />
//             </a>
//           )}
//         </div>
//       </header>

//       {/* Main Preview Canvas */}
//       <main className="flex-1 w-full bg-white overflow-hidden">
//         {loading ? (
//           <div className="h-full w-full bg-[#06060a] flex items-center justify-center gap-2 text-sm text-white/70">
//             <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
//             <span>Loading preview...</span>
//           </div>
//         ) : error ? (
//           <div className="h-full w-full bg-[#06060a] flex flex-col items-center justify-center gap-3 p-6 text-center">
//             <p className="text-sm text-rose-400">{error}</p>
//             <button
//               type="button"
//               onClick={() => navigate("/marketplace")}
//               className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer"
//             >
//               Back to Marketplace
//             </button>
//           </div>
//         ) : demoUrl ? (
//           <iframe
//             key={`${demoUrl}-${reloadKey}`}
//             src={demoUrl}
//             title={`${listing?.title || "Listing"} live demo`}
//             className="w-full h-full border-0 bg-white"
//           />
//         ) : hasSourceFiles ? (
//           <SandpackProvider
//             key={`${studioProjectId}-${reloadKey}`}
//             template="react"
//             files={sandpackFiles}
//             customSetup={{ dependencies: sandpackDeps }}
//             options={{
//               activeFile: sandpackActiveFile,
//               externalResources: ["https://cdn.tailwindcss.com"],
//             }}
//           >
//             <SandpackPreview
//               showRefreshButton
//               style={{ height: "100%", width: "100%" }}
//             />
//           </SandpackProvider>
//         ) : (
//           <div className="h-full w-full bg-[#06060a] flex flex-col items-center justify-center gap-3 p-6 text-center">
//             <p className="text-sm font-medium text-white/85">
//               No live demo URL or Sandpack source files found for this project.
//             </p>
//             <p className="text-xs text-white/50 max-w-md">
//               Add a demo URL to the listing or link a Studio project with source
//               files to preview it here.
//             </p>
//             <button
//               type="button"
//               onClick={() => navigate(listingPath || "/marketplace")}
//               className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white cursor-pointer"
//             >
//               Return to Listing
//             </button>
//           </div>
//         )}
//       </main>
//     </div>
//   );
// }




import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SandpackProvider, SandpackPreview } from "@codesandbox/sandpack-react";
import { ArrowLeft, ExternalLink, Globe, Code2, Loader2, RefreshCw } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";

const DEBUG_PREVIEW = true;

function debugLog(label, payload) {
  if (!DEBUG_PREVIEW) return;
  console.log(`[PreviewDebug] ${label}:`, payload);
}

function findAppCandidate(mappedFiles) {
  const candidates = [
    "/src/App.jsx",
    "/src/App.js",
    "/src/App.tsx",
    "/src/App.ts",
    "/App.jsx",
    "/App.js",
    "/App.tsx",
    "/App.ts",
  ];
  for (const candidate of candidates) {
    if (mappedFiles[candidate]) return candidate;
  }
  return null;
}

function buildAppBridge(appCandidate) {
  const rel = appCandidate.startsWith("/") ? `.${appCandidate}` : appCandidate;
  return `import * as AppMod from "${rel}";

const ResolvedApp = AppMod.default || AppMod.App;

export default function AppBridge(props) {
  if (!ResolvedApp) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif" }}>
        Could not find a default or App export in {rel}
      </div>
    );
  }
  return <ResolvedApp {...props} />;
}
`;
}

export default function MarketplacePreviewPage() {
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { previewFiles, fetchListingByIdOrSlug } = useMarketplace();

  const [listing, setListing] = useState(null);
  const [directFiles, setDirectFiles] = useState(
    location.state?.files || null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const queryDemoUrl = (searchParams.get("demoUrl") || "").trim();

  useEffect(() => {
    debugLog("mount / params changed", {
      idOrSlug,
      queryDemoUrl,
      locationStateKeys: location.state ? Object.keys(location.state) : null,
      hasLocationStateFiles: Boolean(location.state?.files),
      locationStateFileCount: location.state?.files
        ? Object.keys(location.state.files).length
        : 0,
    });

    if (location.state?.files) {
      setDirectFiles(location.state.files);
    }
  }, [idOrSlug, queryDemoUrl, location.state]);

  useEffect(() => {
    let active = true;

    async function loadListingMeta() {
      if (!idOrSlug || queryDemoUrl) {
        debugLog("skipping fetchListingByIdOrSlug", { idOrSlug, queryDemoUrl });
        return;
      }

      setLoading(true);
      setError("");
      debugLog("calling fetchListingByIdOrSlug", idOrSlug);

      try {
        const data = await fetchListingByIdOrSlug(idOrSlug);
        if (!active) return;

        const base =
          data?.data && typeof data.data === "object" ? data.data : data;
        const fetchedListing =
          base?.listing && typeof base.listing === "object"
            ? base.listing
            : base;

        setListing(fetchedListing);

        const candidateFiles =
          base?.files ||
          base?.activeVersion?.files ||
          fetchedListing?.files ||
          fetchedListing?.project?.files ||
          null;

        debugLog("listing response file check", {
          responseKeys: data && typeof data === "object" ? Object.keys(data) : null,
          listingKeys:
            fetchedListing && typeof fetchedListing === "object"
              ? Object.keys(fetchedListing)
              : null,
          publishMethod: fetchedListing?.publishMethod,
          sourceStudioProjectId: fetchedListing?.sourceStudioProjectId,
          activeVersionId: fetchedListing?.activeVersionId,
          foundCandidateFiles: Boolean(candidateFiles),
          candidateFileCount:
            candidateFiles && typeof candidateFiles === "object"
              ? Object.keys(candidateFiles).length
              : 0,
          sampleFilePaths:
            candidateFiles && typeof candidateFiles === "object"
              ? Object.keys(candidateFiles).slice(0, 10)
              : [],
        });

        if (candidateFiles && typeof candidateFiles === "object") {
          setDirectFiles((prev) => prev || candidateFiles);
        }
      } catch (err) {
        if (!active) return;
        debugLog("fetchListingByIdOrSlug error", err);
        setError(err?.message || "Failed to load listing preview.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadListingMeta();
    return () => {
      active = false;
    };
  }, [idOrSlug, queryDemoUrl, fetchListingByIdOrSlug]);

  const demoUrl =
    queryDemoUrl ||
    listing?.demoUrl?.trim() ||
    listing?.previewUrl?.trim() ||
    listing?.liveUrl?.trim() ||
    "";

  const activeFiles = directFiles || previewFiles || null;

  useEffect(() => {
    debugLog("activeFiles state updated", {
      hasDirectFiles: Boolean(directFiles),
      directFileCount: directFiles ? Object.keys(directFiles).length : 0,
      hasContextPreviewFiles: Boolean(previewFiles),
      contextPreviewFileCount: previewFiles
        ? Object.keys(previewFiles).length
        : 0,
      hasActiveFiles: Boolean(activeFiles),
      activeFileCount: activeFiles ? Object.keys(activeFiles).length : 0,
      demoUrl,
    });
  }, [directFiles, previewFiles, activeFiles, demoUrl]);

  const { sandpackFiles, sandpackDeps, sandpackActiveFile, hasSourceFiles } =
    useMemo(() => {
      const rawFiles = activeFiles || {};
      const mapped = {
        "/public/index.html": `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body><div id="root"></div></body>
</html>`,
      };

      const hasClientPrefix = Object.keys(rawFiles).some((p) =>
        p.startsWith("/client/")
      );
      let deps = {};

      for (const [path, entry] of Object.entries(rawFiles)) {
        if (path.startsWith("/server/")) continue;
        const content =
          typeof entry === "string" ? entry : entry?.content || "";
        const spPath = hasClientPrefix ? path.replace(/^\/client/, "") : path;

        if (spPath === "/package.json") {
          try {
            deps = JSON.parse(content).dependencies || {};
          } catch {
            debugLog("failed to parse /package.json dependencies", content);
          }
          continue;
        }

        if (
          spPath &&
          spPath !== "/public/index.html" &&
          spPath !== "/index.html"
        ) {
          mapped[spPath] = content;
        }
      }

      let activeEntry = "/App.js";
      const appCandidate = findAppCandidate(mapped);
      if (!mapped["/App.js"] && appCandidate) {
        mapped["/App.js"] = buildAppBridge(appCandidate);
        activeEntry = appCandidate;
      } else if (mapped["/src/App.jsx"]) {
        activeEntry = "/src/App.jsx";
      } else if (mapped["/src/App.js"]) {
        activeEntry = "/src/App.js";
      }

      const result = {
        sandpackFiles: mapped,
        sandpackDeps: deps,
        sandpackActiveFile: activeEntry,
        hasSourceFiles: Object.keys(rawFiles).length > 0,
      };

      debugLog("sandpack config built", {
        hasSourceFiles: result.hasSourceFiles,
        sandpackActiveFile: result.sandpackActiveFile,
        sandpackDepsKeys: Object.keys(result.sandpackDeps),
        mappedFileKeys: Object.keys(result.sandpackFiles),
      });

      return result;
    }, [activeFiles]);

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[#06060a] text-white overflow-hidden">
      <header className="h-14 px-4 border-b border-white/10 bg-[#0b0b12] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-white/85 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">
              {listing?.title || "Website Preview"}
            </div>
            <div className="text-[11px] text-white/50 flex items-center gap-1.5 truncate">
              {demoUrl ? (
                <>
                  <Globe className="w-3 h-3 text-indigo-400 shrink-0" />
                  <span className="truncate">{demoUrl}</span>
                </>
              ) : (
                <>
                  <Code2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>Sandpack Live Preview</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-white/80 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reload</span>
          </button>

          {demoUrl && (
            <a
              href={demoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white"
            >
              <span>Open Demo URL</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </header>

      <main className="flex-1 w-full bg-white overflow-hidden">
        {loading && !hasSourceFiles && !demoUrl ? (
          <div className="h-full w-full bg-[#06060a] flex items-center justify-center gap-2 text-sm text-white/70">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
            <span>Loading preview...</span>
          </div>
        ) : demoUrl ? (
          <iframe
            key={`${demoUrl}-${reloadKey}`}
            src={demoUrl}
            title={`${listing?.title || "Listing"} live demo`}
            className="w-full h-full border-0 bg-white"
          />
        ) : hasSourceFiles ? (
          <SandpackProvider
            key={`sandpack-${reloadKey}`}
            template="react"
            files={sandpackFiles}
            customSetup={{ dependencies: sandpackDeps }}
            options={{
              activeFile: sandpackActiveFile,
              externalResources: ["https://cdn.tailwindcss.com"],
            }}
          >
            <SandpackPreview
              showRefreshButton
              style={{ height: "100%", width: "100%" }}
            />
          </SandpackProvider>
        ) : (
          <div className="h-full w-full bg-[#06060a] flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm font-medium text-white/85">
              {error || "No live demo URL or project files available for preview."}
            </p>
            <button
              type="button"
              onClick={() => navigate("/marketplace")}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white cursor-pointer"
            >
              Back to Marketplace
            </button>
          </div>
        )}
      </main>
    </div>
  );
}