// Two small things that belong to this device only, so no database change is needed:
// which ideas you marked as priority, and an idea's own cover picture.
// Priority is a list of idea ids in browser storage ("sq-priority"). A cover is a
// reduced picture kept in the photo store under "cover:<id>", with the list of
// ids in browser storage ("sq-covers"). Both go into a backup and are removed by
// Delete all data, which clears every "sq-" key and the photo store.
import { cleanPhotoLink } from "./photoLink";
import { useSyncExternalStore } from "react";
import { deleteStored, getStored, putStored } from "./photoStore";
import { read, write } from "./storage";

const PRIORITY = "sq-priority";
const COVERS = "sq-covers";
const CHANGED = "sq-extras";

let priority: string[] = read<string[]>(PRIORITY, []);
const covers = new Map<string, string>();
let version = 0;
const listeners = new Set<() => void>();
const changed = () => { version += 1; listeners.forEach((listener) => listener()); window.dispatchEvent(new Event(CHANGED)); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => version;

const coverIds = () => read<string[]>(COVERS, []);

// Before the first screen: fetch the covers so they show at once.
export async function loadCovers() {
  await Promise.all(coverIds().map(async (id) => {
    const data = await getStored(`cover:${id}`).catch(() => undefined);
    if (data) covers.set(id, data);
  }));
}

const isPriority = (id: string) => priority.includes(id);
export const priorityIds = () => priority;

export const setPriority = (id: string, on: boolean) => setPriorities([id], on);
export function setPriorities(ids: string[], on: boolean) {
  const next = on ? [...new Set([...priority, ...ids])] : priority.filter((value) => !ids.includes(value));
  if (!write({ [PRIORITY]: next })) return false;
  priority = next;
  changed();
  return true;
}

// Re-renders a component when a priority mark or a cover changes.
export function useExtras() {
  useSyncExternalStore(subscribe, snapshot);
  return { isPriority, priority, cover: (id: string) => covers.get(id) };
}

// A picture from the device, reduced so that it stays small.
export function reducePicture(file: Blob, longest = 1000, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, longest / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file is not a picture")); };
    image.src = url;
  });
}

export async function setCover(id: string, file: Blob) {
  const data = await reducePicture(file);
  await putStored(`cover:${id}`, data);
  const ids = [...new Set([...coverIds(), id])];
  if (!write({ [COVERS]: ids })) { await deleteStored(`cover:${id}`).catch(() => {}); throw new Error("Browser storage is full"); }
  covers.set(id, data);
  changed();
}

// A link to a picture on the web, for a built-in idea. Your own ideas keep theirs in the
// idea itself, where it syncs.
export async function setCoverLink(id: string, url: string) {
  await putStored(`cover:${id}`, url);
  if (!write({ [COVERS]: [...new Set([...coverIds(), id])] })) { await deleteStored(`cover:${id}`).catch(() => {}); throw new Error("Browser storage is full"); }
  covers.set(id, url);
  changed();
}

export async function removeCover(id: string) {
  write({ [COVERS]: coverIds().filter((value) => value !== id) });
  covers.delete(id);
  changed();
  await deleteStored(`cover:${id}`).catch(() => {});
}

type ExtrasBackup = { priority: string[]; covers: Record<string, string> };

export async function exportExtras(): Promise<ExtrasBackup> {
  const all: Record<string, string> = {};
  for (const id of coverIds()) {
    const data = covers.get(id) || (await getStored(`cover:${id}`).catch(() => undefined));
    if (data) all[id] = data;
  }
  return { priority, covers: all };
}

// Takes only what is valid. A backup without this part leaves what is here alone.
export async function restoreExtras(value: unknown) {
  if (!value || typeof value !== "object") return;
  const { priority: marked, covers: pictures } = value as Partial<ExtrasBackup>;
  if (Array.isArray(marked)) {
    const next = [...new Set(marked.filter((id): id is string => typeof id === "string"))].slice(0, 5000);
    if (write({ [PRIORITY]: next })) priority = next;
  }
  if (pictures && typeof pictures === "object") {
    const kept: string[] = [];
    for (const [id, data] of Object.entries(pictures)) {
      if (typeof data !== "string" || !(data.startsWith("data:image/") || cleanPhotoLink(data) === data)) continue;
      try { await putStored(`cover:${id}`, data); covers.set(id, data); kept.push(id); } catch { /* This one picture stays out; the rest is restored. */ }
    }
    write({ [COVERS]: kept });
    for (const id of [...covers.keys()]) if (!kept.includes(id)) covers.delete(id);
  }
  changed();
}
