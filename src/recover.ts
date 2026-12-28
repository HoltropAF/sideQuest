import { withPhotos } from "./photoStore";

// Ways out when the app itself misbehaves. None of them removes saved data.
export async function clearAppCache() {
  if ("serviceWorker" in navigator) await Promise.all((await navigator.serviceWorker.getRegistrations()).map((registration) => registration.unregister()));
  if ("caches" in window) await Promise.all((await caches.keys()).filter((key) => key.startsWith("sidequest")).map((key) => caches.delete(key)));
  window.location.reload();
}

// A backup read straight from storage, in the shape "Restore a backup" accepts.
export async function rescueBackup() {
  const stored = (key: string) => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return localStorage.getItem(key);
    }
  };
  return { app: "SideQuest", version: 1, exportedAt: new Date().toISOString(), customItems: stored("sq-items"), savedIds: stored("sq-saved"), visits: await withPhotos(Array.isArray(stored("sq-visits")) ? stored("sq-visits") : []), syncedSnapshot: [], serverRows: stored("sq-remote-rows") };
}
