export function initSseStream(req, res, { heartbeatMs = 15000 } = {}) {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const abortController = new AbortController();
  let closed = false;

  const isStreamClosed = () => closed || res.writableEnded || res.destroyed;

  const sendEvent = (eventName, data) => {
    if (isStreamClosed()) return;
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const heartbeat = setInterval(() => {
    if (!isStreamClosed()) {
      res.write(`: ping\n\n`);
    }
  }, heartbeatMs);
  heartbeat.unref?.();

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    if (!abortController.signal.aborted) {
      abortController.abort();
    }
  };

  req.on("close", cleanup);
  req.on("aborted", cleanup);
  res.on("close", cleanup);

  return {
    signal: abortController.signal,
    sendEvent,
    isClosed: isStreamClosed,
    end: () => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      if (!res.writableEnded && !res.destroyed) {
        res.end();
      }
    },
  };
}