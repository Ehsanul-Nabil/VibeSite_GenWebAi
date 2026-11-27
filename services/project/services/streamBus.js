import { EventEmitter } from "events";

const emitter = new EventEmitter();
emitter.setMaxListeners(500);

const activeRuns = new Map(); // projectId -> { aborted: boolean, controllers: Set<AbortController> }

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

export function startProjectRun(projectId) {
  const key = String(projectId);
  const run = { aborted: false, controllers: new Set() };
  activeRuns.set(key, run);
  return run;
}

export function registerRunAbortController(projectId, controller) {
  const run = activeRuns.get(String(projectId));
  if (!run || !controller) return;
  if (run.aborted) {
    controller.abort();
    return;
  }
  run.controllers.add(controller);
}

export function isProjectRunAborted(projectId) {
  return Boolean(activeRuns.get(String(projectId))?.aborted);
}

export function cancelProjectRun(projectId) {
  const key = String(projectId);
  const run = activeRuns.get(key);
  if (!run) {
    // Still mark aborted in case a stream checks right after stop is clicked
    activeRuns.set(key, { aborted: true, controllers: new Set() });
    return true;
  }
  run.aborted = true;
  for (const ctrl of run.controllers) {
    try {
      ctrl.abort();
    } catch {}
  }
  run.controllers.clear();
  return true;
}

export function clearProjectRun(projectId) {
  activeRuns.delete(String(projectId));
}