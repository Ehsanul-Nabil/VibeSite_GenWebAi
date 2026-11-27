import { EventEmitter } from "events";

const emitter = new EventEmitter();
// Support multiple concurrent projects / listeners without Node warnings
emitter.setMaxListeners(500);

export function publishProjectEvent(projectId, event, payload = {}) {
  if (!projectId || !event) return;
  emitter.emit(`project:${String(projectId)}`, {
    event,
    payload,
    timestamp: Date.now(),
  });
}

export function subscribeProjectEvents(projectId, listener) {
  if (!projectId || typeof listener !== "function") {
    return () => {};
  }
  const channel = `project:${String(projectId)}`;
  emitter.on(channel, listener);
  return () => {
    emitter.off(channel, listener);
  };
}