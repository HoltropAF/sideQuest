import { useEffect, useState } from "react";
import { topLayer } from "./components/layers";

// A new version that has downloaded and waits to be let in.
let waiting: ServiceWorker | null = null;
const listeners = new Set<() => void>();
const set = (worker: ServiceWorker | null) => {
  waiting = worker;
  listeners.forEach((listener) => listener());
};

function watch(registration: ServiceWorkerRegistration) {
  // Only an update waits for a choice; a first install has nothing to replace.
  const note = (worker: ServiceWorker) => { if (worker.state === "installed" && navigator.serviceWorker.controller) set(worker); };
  const follow = (worker: ServiceWorker | null) => {
    if (!worker) return;
    note(worker);
    worker.addEventListener("statechange", () => note(worker));
  };
  follow(registration.waiting);
  follow(registration.installing);
  registration.addEventListener("updatefound", () => follow(registration.installing));
}

let accepted = false;

export function registerWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // Reload only after "Update now", never under the person's hands.
    if (accepted) window.location.reload();
    accepted = false;
  });
  window.addEventListener("load", () => void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then(watch));
}

type ApplyResult = "reloading" | "busy";

export function applyUpdate(): ApplyResult {
  // An open sheet may hold something not yet saved.
  if (topLayer()) return "busy";
  accepted = true;
  if (waiting) waiting.postMessage({ type: "SKIP_WAITING" });
  else window.location.reload();
  return "reloading";
}

const installed = (worker: ServiceWorker) => new Promise<void>((resolve) => {
  if (worker.state !== "installing") return resolve();
  worker.addEventListener("statechange", () => { if (worker.state !== "installing") resolve(); });
});

export type CheckResult = "ready" | "current" | "offline" | "unavailable";

export async function checkForUpdate(): Promise<CheckResult> {
  if (!navigator.onLine) return "offline";
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (!registration) return "unavailable";
    await registration.update();
    const coming = registration.installing;
    if (coming) await Promise.race([installed(coming), new Promise((resolve) => setTimeout(resolve, 20000))]);
    if (registration.waiting) {
      set(registration.waiting);
      return "ready";
    }
    const latest = await fetch("/version.json", { cache: "no-store" }).then((response) => response.json()) as { build: string };
    return latest.build === __APP_BUILD__ ? "current" : "unavailable";
  } catch {
    return "unavailable";
  }
}

export function useUpdateReady() {
  const [ready, setReady] = useState(Boolean(waiting));
  useEffect(() => {
    const listener = () => setReady(Boolean(waiting));
    listeners.add(listener);
    listener();
    return () => { listeners.delete(listener); };
  }, []);
  return ready;
}
