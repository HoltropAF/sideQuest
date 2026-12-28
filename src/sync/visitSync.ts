// Whole visits, every one of them, between the devices of one account. The older sync puts
// the latest dated visit of an idea on the idea itself; this keeps all visits with their
// rating, who joined and what was spent, in a table of their own. It runs after the older
// one and works without the table too: then nothing here happens.
//
// Two rules keep memories safe. A visit is deleted elsewhere only when it was deleted by
// hand (it is then in `gone`), never because a device happens not to have it. And when a
// visit was changed on two devices, the changes are put together field by field.
import { LOCAL_PHOTO, photoData } from "../photoStore";
import { isVisit, REMOTE_PHOTO, type StoredVisit } from "../visits";
import { PhotoRefused } from "./engine";
import { isMirror, photoPath, type SyncState } from "./merge";

// The private note is left out: it is promised to stay on the device.
export type VisitData = { itemId: string; date: string; rating: number; note: string; companions: string; photos: string[]; wouldAgain: string; actualSpend: string; highlight: string };
export type VisitRow = { id: string; item_id: string; data: unknown; deleted: boolean };
export type VisitState = { uid: string; base: Record<string, VisitData>; refused?: string[]; off?: boolean };
type VisitPush = { id: string; data: VisitData | null };
export type VisitRemote = {
  // null when this project has no table for visits.
  listVisits(): Promise<VisitRow[] | null>;
  // `data` null marks the visit as deleted.
  putVisit(id: string, data: VisitData | null, itemId: string): Promise<void>;
  uploadPhoto(path: string, dataUrl: string): Promise<void>;
};

export const emptyVisits = (uid: string): VisitState => ({ uid, base: {} });

const text = (value: unknown, most = 4000) => (typeof value === "string" ? value.slice(0, most) : "");

// What another device stored, with nothing in it that should not be there.
export function readVisit(uid: string, row: VisitRow): VisitData | null {
  const raw = typeof row.data === "object" && row.data ? row.data as Record<string, unknown> : {};
  const itemId = text(row.item_id, 80), rating = Number(raw.rating), date = text(raw.date, 10);
  if (!itemId || (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))) return null;
  return {
    itemId, date, rating: rating >= 1 && rating <= 5 ? Math.round(rating) : 0, note: text(raw.note), companions: text(raw.companions, 500),
    // Only photos in this user's own folder.
    photos: (Array.isArray(raw.photos) ? raw.photos : []).filter((path): path is string => typeof path === "string" && path.startsWith(`${uid}/`) && !path.split("/").includes("..")).slice(0, 10),
    wouldAgain: ["yes", "maybe", "no"].includes(text(raw.wouldAgain)) ? text(raw.wouldAgain) : "", actualSpend: text(raw.actualSpend, 100), highlight: text(raw.highlight, 1000),
  };
}

const photosOf = (visit: StoredVisit) => (visit.photos?.length ? visit.photos : visit.photo ? [visit.photo] : []).filter((photo) => /^(data|sb|idb):/.test(photo));

export function dataOf(uid: string, visit: StoredVisit, refused: string[] = []): VisitData {
  return {
    itemId: visit.itemId, date: visit.date || "", rating: Number(visit.rating) || 0, note: (visit.note || "").trim(), companions: (visit.companions || "").trim(),
    photos: [...new Set(photosOf(visit).map((photo) => photoPath(uid, visit.itemId, photo)))].filter((path) => !refused.includes(path)),
    wouldAgain: visit.wouldAgain || "", actualSpend: visit.actualSpend || "", highlight: visit.highlight || "",
  };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const fields = ["itemId", "date", "rating", "note", "companions", "photos", "wouldAgain", "actualSpend", "highlight"] as const;

// Field by field: what only one side changed is taken from that side. Changed on both,
// the device in your hand wins.
export function combine(base: VisitData | undefined, here: VisitData, there: VisitData): VisitData {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    const mine = here[field], theirs = there[field], before = base?.[field];
    // Never seen before on this device: an empty field here means "nothing to add".
    const untouched = base ? same(mine, before) : !mine || (Array.isArray(mine) && !mine.length);
    out[field] = untouched ? theirs : mine;
  }
  if (!base) out.photos = [...new Set([...there.photos, ...here.photos])];
  return out as VisitData;
}

// The visit as this device keeps it: photos it already holds stay as they are.
function toVisit(uid: string, id: string, data: VisitData, current: StoredVisit | undefined, refused: string[]): StoredVisit {
  const held = new Map((current ? photosOf(current) : []).map((photo) => [photoPath(uid, current!.itemId, photo), photo]));
  const kept = [...held].filter(([path]) => refused.includes(path)).map(([, photo]) => photo);
  const next: StoredVisit = { visitStatus: "visited", ...current, ...data, id, photos: [...data.photos.map((path) => held.get(path) || REMOTE_PHOTO + path), ...kept] };
  // An old single photo is now in the list. A link to a web picture stays.
  if (next.photo && /^(data|sb|idb):/.test(next.photo)) next.photo = "";
  return next;
}

export function mergeVisits(visits: StoredVisit[], rows: VisitRow[], state: VisitState, gone: string[]) {
  const { uid } = state, refused = state.refused || [];
  const base = { ...state.base }, renamed: Record<string, string> = {}, pushes: VisitPush[] = [];
  let mine = [...visits];
  const deleted = new Set(gone), known = new Map(rows.map((row) => [row.id, row]));
  const syncs = (visit: StoredVisit) => isVisit(visit) && !visit.localOnly && !isMirror(visit);
  const replace = (id: string, next: StoredVisit | null) => { mine = next ? mine.map((visit) => (visit.id === id ? next : visit)) : mine.filter((visit) => visit.id !== id); };

  for (const row of rows) {
    const there = row.deleted ? null : readVisit(uid, row);
    if (deleted.has(row.id)) {
      if (!row.deleted) pushes.push({ id: row.id, data: null });
      delete base[row.id];
      continue;
    }
    const local = mine.find((visit) => visit.id === row.id);
    if (row.deleted) {
      // Deleted elsewhere. Changed here since: then it is still wanted, and goes back.
      if (local && base[row.id] && same(dataOf(uid, local, refused), base[row.id])) replace(row.id, null);
      else if (local && syncs(local)) pushes.push({ id: row.id, data: dataOf(uid, local, refused) });
      if (!mine.some((visit) => visit.id === row.id)) delete base[row.id];
      continue;
    }
    // Something this version cannot read is left alone.
    if (!there) continue;
    if (!local) {
      // The older sync makes its own copy of a visit, with an id that starts with
      // "imported-". The same idea on the same day is then the same visit: one stays.
      const twin = there.date ? mine.find((visit) => visit.itemId === there.itemId && visit.date === there.date && isVisit(visit) && visit.id.startsWith("imported-") !== row.id.startsWith("imported-")) : undefined;
      if (twin && row.id.startsWith("imported-")) {
        const joined = combine(undefined, dataOf(uid, twin, refused), there);
        replace(twin.id, toVisit(uid, twin.id, joined, twin, refused));
        pushes.push({ id: row.id, data: null });
        delete base[row.id];
        continue;
      }
      if (twin) {
        const joined = isMirror(twin) ? there : combine(undefined, dataOf(uid, twin, refused), there);
        replace(twin.id, toVisit(uid, row.id, joined, twin, refused));
        renamed[twin.id] = row.id;
        if (known.has(twin.id) && !known.get(twin.id)!.deleted) pushes.push({ id: twin.id, data: null });
        delete base[twin.id];
      } else mine = [...mine, toVisit(uid, row.id, there, undefined, refused)];
      base[row.id] = there;
      continue;
    }
    const here = dataOf(uid, local, refused), joined = combine(base[row.id], here, there);
    if (!same(joined, here)) replace(row.id, toVisit(uid, row.id, joined, local, refused));
    base[row.id] = there;
  }

  // What is here and not, or not like this, on the server.
  for (const visit of mine) {
    if (!syncs(visit) || pushes.some((push) => push.id === visit.id && push.data)) continue;
    const here = dataOf(uid, visit, refused);
    if (!same(here, base[visit.id]) || !known.has(visit.id)) pushes.push({ id: visit.id, data: here });
  }
  return { visits: mine, state: { ...state, base }, renamed, pushes, settled: gone.filter((id) => !known.has(id) || known.get(id)!.deleted) };
}

// Visits that still have to be sent, for the "waiting" line.
export function visitsWaiting(visits: StoredVisit[], state: VisitState | null, gone: string[]): number {
  if (!state || state.off) return 0;
  return gone.length + visits.filter((visit) => isVisit(visit) && !visit.localOnly && !isMirror(visit) && !same(dataOf(state.uid, visit, state.refused), state.base[visit.id])).length;
}

export type VisitStore = {
  read(): { visits: StoredVisit[]; visitState: VisitState | null; visitsGone: string[]; state: SyncState | null };
  write(changes: Partial<{ visits: StoredVisit[]; visitState: VisitState; visitsGone: string[]; state: SyncState }>): boolean;
};

export async function syncVisits(store: VisitStore, remote: VisitRemote, uid: string): Promise<{ error: string | null }> {
  const stateNow = () => { const { visitState } = store.read(); return visitState?.uid === uid ? visitState : emptyVisits(uid); };
  const save = (changes: Parameters<VisitStore["write"]>[0]) => { if (!store.write(changes)) throw new Error("This browser’s storage is full or blocked"); };
  const errors: string[] = [];
  try {
    const rows = await remote.listVisits();
    if (!rows) { if (!stateNow().off) save({ visitState: { ...stateNow(), off: true } }); return { error: null }; }
    // Read, merge and write without a pause, so nothing typed in between is lost.
    const now = store.read(), merged = mergeVisits(now.visits, rows, { ...stateNow(), off: false }, now.visitsGone);
    // The older sync remembers which visit its note and photos came from.
    let state = now.state;
    if (state && Object.keys(merged.renamed).length) {
      const name = (id?: string) => (id && merged.renamed[id]) || id;
      state = { ...state, base: Object.fromEntries(Object.entries(state.base).map(([id, entry]) => [id, { ...entry, noteFrom: name(entry.noteFrom), photosFrom: name(entry.photosFrom) }])) };
    }
    save({ ...(same(merged.visits, now.visits) ? {} : { visits: merged.visits }), ...(state !== now.state && state ? { state } : {}), visitState: merged.state, visitsGone: now.visitsGone.filter((id) => !merged.settled.includes(id)) });
    for (const push of merged.pushes) {
      try {
        let data = push.data;
        if (data) {
          const visit = store.read().visits.find((candidate) => candidate.id === push.id);
          for (const photo of visit ? photosOf(visit) : []) {
            const path = photoPath(uid, visit!.itemId, photo);
            if (photo.startsWith(REMOTE_PHOTO) || !data.photos.includes(path)) continue;
            const file = photoData(photo);
            if (!file && photo.startsWith(LOCAL_PHOTO)) throw new Error("a photo could not be read on this device");
            try { await remote.uploadPhoto(path, file || photo); } catch (error) {
              if (!(error instanceof PhotoRefused)) throw error;
              // It stays here, and the rest of the visit goes.
              const state = stateNow();
              save({ visitState: { ...state, refused: [...new Set([...(state.refused || []), path])] } });
              data = { ...data, photos: data.photos.filter((value) => value !== path) };
            }
          }
        }
        await remote.putVisit(push.id, data, data?.itemId || String(rows.find((row) => row.id === push.id)?.item_id || "deleted"));
        const state = stateNow(), base = { ...state.base };
        if (data) base[push.id] = data; else delete base[push.id];
        save({ visitState: { ...state, base }, ...(data ? {} : { visitsGone: store.read().visitsGone.filter((id) => id !== push.id) }) });
      } catch (error) { errors.push(error instanceof Error ? error.message : String((error as { message?: string })?.message || error)); }
    }
  } catch (error) { errors.push(error instanceof Error ? error.message : String((error as { message?: string })?.message || error)); }
  return { error: errors.length ? `Visits: ${errors[0]}${errors.length > 1 ? ` (and ${errors.length - 1} more)` : ""}` : null };
}
