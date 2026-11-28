import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { SandpackProvider, SandpackPreview } from "@codesandbox/sandpack-react";
import { Loader2, ArrowLeft } from "lucide-react";
import api from "../api/api";

const GATEWAY_URL =
  import.meta.env.VITE_SERVER_URL ||
  import.meta.env.VITE_GATEWAY_URL ||
  "http://localhost:3000";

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

export default function PublishedProject() {
  const { id: projectId } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!projectId) return;
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(
          `${GATEWAY_URL}/api/projects/public/${projectId}`
        );
        if (!active) return;
        setProject(data.project || data);
      } catch (err) {
        if (!active) return;
        setError(
          err?.response?.data?.error ||
            err?.message ||
            "Failed to load published project"
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [projectId]);

  const { sandpackFiles, sandpackDeps, sandpackActiveFile } = useMemo(() => {
    const rawFiles = project?.files || {};
    const mapped = {
      "/public/index.html": `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="https://cdn.tailwindcss.com"></script>
    <script>window.__VIBESITE_API_BASE__ = "${GATEWAY_URL}/runtime/${projectId}";</script>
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
      const content = typeof entry === "string" ? entry : entry?.content || "";
      const spPath = hasClientPrefix ? path.replace(/^\/client/, "") : path;

      if (spPath === "/package.json") {
        try {
          deps = JSON.parse(content).dependencies || {};
        } catch {
          // ignore
        }
        continue;
      }

      if (spPath && spPath !== "/public/index.html" && spPath !== "/index.html") {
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

    return {
      sandpackFiles: mapped,
      sandpackDeps: deps,
      sandpackActiveFile: activeEntry,
    };
  }, [project, projectId]);

  if (loading) {
    return (
      <div className="h-screen bg-zinc-950 text-zinc-200 flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
        <span>Loading published app...</span>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="h-screen bg-zinc-950 text-zinc-200 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-rose-400">
          {error || "Published project not found"}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-white overflow-hidden">
      {project.sandboxUrls?.frontendUrl ? (
        <iframe
          src={project.sandboxUrls.frontendUrl}
          title={project.name || "Published App"}
          className="w-full h-full border-0"
        />
      ) : (
        <SandpackProvider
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
      )}
    </div>
  );
}