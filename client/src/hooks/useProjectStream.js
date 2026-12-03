
// import { useEffect, useRef, useState } from "react";

// const DEFAULT_GATEWAY_URL =
//   import.meta.env.VITE_SERVER_URL ||
//   import.meta.env.VITE_GATEWAY_URL ||
//   "http://localhost:3000";

// export function useProjectStream({
//   projectId,
//   enabled = false,
//   baseUrl,
//   onPlan,
//   onFileStart,
//   onFileChunk,
//   onFileComplete,
//   onStatusChange,
//   onGenerationComplete,
//   onGenerationError,
// }) {
//   const [isConnected, setIsConnected] = useState(false);
//   const [streamingFiles, setStreamingFiles] = useState({});
//   const callbacksRef = useRef({});

//   callbacksRef.current = {
//     onPlan,
//     onFileStart,
//     onFileChunk,
//     onFileComplete,
//     onStatusChange,
//     onGenerationComplete,
//     onGenerationError,
//   };

//   useEffect(() => {
//     if (!projectId || !enabled) {
//       setIsConnected(false);
//       return;
//     }

//     const resolvedBase = (baseUrl || DEFAULT_GATEWAY_URL).replace(/\/+$/, "");
//     const url = `${resolvedBase}/api/projects/${projectId}/stream`;
//     const es = new EventSource(url, { withCredentials: true });

//     es.addEventListener("connected", () => {
//       setIsConnected(true);
//     });

//     es.addEventListener("plan", (e) => {
//       try {
//         const data = JSON.parse(e.data);
//         callbacksRef.current.onPlan?.(data);
//       } catch {}
//     });

//     es.addEventListener("status", (e) => {
//       try {
//         const data = JSON.parse(e.data);
//         callbacksRef.current.onStatusChange?.(data);
//       } catch {}
//     });

//     es.addEventListener("file:start", (e) => {
//       try {
//         const data = JSON.parse(e.data);
//         const filePath = data?.path;
//         if (!filePath) return;

//         setStreamingFiles((prev) => ({ ...prev, [filePath]: true }));
//         callbacksRef.current.onFileStart?.(filePath);
//       } catch {}
//     });

//     es.addEventListener("file:chunk", (e) => {
//       try {
//         const data = JSON.parse(e.data);
//         const filePath = data?.path;
//         if (!filePath) return;

//         setStreamingFiles((prev) => ({ ...prev, [filePath]: true }));
//         callbacksRef.current.onFileChunk?.(filePath, data?.content ?? "");
//       } catch {}
//     });

//     es.addEventListener("file:complete", (e) => {
//       try {
//         const data = JSON.parse(e.data);
//         const filePath = data?.path;
//         if (!filePath) return;

//         setStreamingFiles((prev) => ({ ...prev, [filePath]: false }));
//         callbacksRef.current.onFileComplete?.(filePath, data?.content ?? "");
//       } catch {}
//     });

//     es.addEventListener("generation:complete", (e) => {
//       try {
//         const data = JSON.parse(e.data);
//         setStreamingFiles({});
//         callbacksRef.current.onGenerationComplete?.(data);
//       } catch {}
//     });

//     es.addEventListener("generation:error", (e) => {
//       try {
//         const data = JSON.parse(e.data);
//         setStreamingFiles({});
//         callbacksRef.current.onGenerationError?.(data);
//       } catch {}
//     });

//     es.onerror = () => {
//       setIsConnected(false);
//     };

//     return () => {
//       setIsConnected(false);
//       es.close();
//     };
//   }, [projectId, enabled, baseUrl]);

//   return { isConnected, streamingFiles };
// }


import { useEffect, useRef, useState } from "react";

const DEFAULT_GATEWAY_URL =
  import.meta.env.VITE_SERVER_URL ||
  import.meta.env.VITE_GATEWAY_URL ||
  "http://localhost:3000";

export function useProjectStream({
  projectId,
  enabled = false,
  baseUrl,
  onPlan,
  onFileStart,
  onFileChunk,
  onFileComplete,
  onStatusChange,
  onGenerationComplete,
  onGenerationError,
}) {
  const [isConnected, setIsConnected] = useState(false);
  const [streamingFiles, setStreamingFiles] = useState({});
  const callbacksRef = useRef({});

  callbacksRef.current = {
    onPlan,
    onFileStart,
    onFileChunk,
    onFileComplete,
    onStatusChange,
    onGenerationComplete,
    onGenerationError,
  };

  useEffect(() => {
    if (!projectId || !enabled) {
      setIsConnected(false);
      setStreamingFiles({});
      return;
    }

    const resolvedBase = (baseUrl || DEFAULT_GATEWAY_URL).replace(/\/+$/, "");
    const url = `${resolvedBase}/api/projects/${projectId}/stream`;
    const es = new EventSource(url, { withCredentials: true });

    es.addEventListener("connected", () => {
      setIsConnected(true);
    });

    es.addEventListener("plan", (e) => {
      try {
        const data = JSON.parse(e.data);
        callbacksRef.current.onPlan?.(data);
      } catch {}
    });

    es.addEventListener("status", (e) => {
      try {
        const data = JSON.parse(e.data);
        callbacksRef.current.onStatusChange?.(data);
      } catch {}
    });

    es.addEventListener("file:start", (e) => {
      try {
        const data = JSON.parse(e.data);
        const filePath = data?.path;
        if (!filePath) return;

        setStreamingFiles((prev) => ({ ...prev, [filePath]: true }));
        callbacksRef.current.onFileStart?.(filePath);
      } catch {}
    });

    es.addEventListener("file:chunk", (e) => {
      try {
        const data = JSON.parse(e.data);
        const filePath = data?.path;
        if (!filePath) return;

        setStreamingFiles((prev) => ({ ...prev, [filePath]: true }));
        callbacksRef.current.onFileChunk?.(filePath, data?.content ?? "");
      } catch {}
    });

    es.addEventListener("file:complete", (e) => {
      try {
        const data = JSON.parse(e.data);
        const filePath = data?.path;
        if (!filePath) return;

        setStreamingFiles((prev) => {
          const next = { ...prev };
          delete next[filePath];
          return next;
        });
        callbacksRef.current.onFileComplete?.(filePath, data?.content ?? "");
      } catch {}
    });

    es.addEventListener("generation:complete", (e) => {
      try {
        const data = JSON.parse(e.data);
        setStreamingFiles({});
        callbacksRef.current.onGenerationComplete?.(data);
      } catch {}
    });

    es.addEventListener("generation:error", (e) => {
      try {
        const data = JSON.parse(e.data);
        setStreamingFiles({});
        callbacksRef.current.onGenerationError?.(data);
      } catch {}
    });

    es.onerror = () => {
      setIsConnected(false);
    };

    return () => {
      setIsConnected(false);
      es.close();
    };
  }, [projectId, enabled, baseUrl]);

  return { isConnected, streamingFiles };
}