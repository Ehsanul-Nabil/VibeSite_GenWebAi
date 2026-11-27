import { useEffect, useRef, useState } from "react";

const PROJECT_API_URL =
  import.meta.env.VITE_PROJECT_API_URL || "http://localhost:4002";

export function useProjectStream({
  projectId,
  enabled = false,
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
      return;
    }

    const url = `${PROJECT_API_URL}/api/projects/${projectId}/stream`;
    const es = new EventSource(url);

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

        setStreamingFiles((prev) => ({ ...prev, [filePath]: false }));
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
  }, [projectId, enabled]);

  return { isConnected, streamingFiles };
}