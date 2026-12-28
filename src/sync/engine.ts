import { reconcileImportedVisits, type StoredVisit } from "../visits";
import type { RowPatch } from "../edits";
import { emptyState, isMirror, isShown, mergeRemote, ownPath, planSync, removalPath, type LocalData, type LocalItem, type Plan, type Row, type SyncState } from "./merge";

// A photo that can never be uploaded as it is. It stays on the device.
export class PhotoRefused extends Error {}

// The server did not answer at all, or answered that it cannot serve.
export class Unreachable extends Error {}

// Everything the engine needs from Supabase. Each call either succeeds with the
// server's confirmation or throws.
export type Remote = {
  listActivities(): Promise<Row[]>;
  listSaved(): Promise<string[]>;
  insertActivity(row: Record<string, unknown>): Promise<Row>;
  updateActivity(id: string, patch: Record<string, unknown>): Promise<Row>;
  setSaved(id: string, saved: boolean): Promise<void>;
  uploadPhoto(path: string, dataUrl: string): Promise<void>;
  photoExists(path: string): Promise<boolean>;
  // Every photo stored for one idea.
  listPhotos(id: string): Promise<string[]>;
  // Resolves only when the row is gone.
  deleteActivity(id: string): Promise<void>;
  // Resolves only when the object is gone.
  deletePhoto(path: string): Promise<void>;
};

export type Snapshot = LocalData & {
  removals: string[];
  // Changes to stored ideas and deletions, waiting to reach the server.
  edits: Record<string, RowPatch>;
  deletions: string[];
  // Ideas deleted on another device that visits here still refer to.
  gone: Record<string, Row>;
  state: SyncState | null;
  rows: Row[];
};

// read() and write() are synchronous, so a read followed by a write cannot be
// interrupted by the person using the app.
export type Store = {
  read(): Snapshot;
  write(changes: Partial<Snapshot>): boolean;
};

const RETRY_DELAYS = [5_000, 30_000, 120_000, 600_000];
export const retryDelay = (failures: number) => RETRY_DELAYS[Math.min(Math.max(failures, 1), RETRY_DELAYS.length) - 1];

const STORAGE_FULL = "This browser’s storage is full or blocked";
const save = (store: Store, changes: Partial<Snapshot>) => {
  if (!store.write(changes)) throw new Error(STORAGE_FULL);
};
const message = (error: unknown) => (error instanceof Error ? error.message : String((error as { message?: string })?.message || error));

const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export const newId = () => crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));

function toRow(item: LocalItem, uid: string): Record<string, unknown> {
  const price = Number(String(item.price || "").replace(",", ".").match(/\d+(?:\.\d+)?/)?.[0]) || null;
  const categories = [item.category, ...(item.tags || "").split(",").map((value) => value.trim()).filter(Boolean)];
  if (item.kind === "food" && !categories.some((value) => /food|drink|restaurant|bar/i.test(value))) categories.push("Food & drink");
  const area = item.area && item.area !== "Location needed" ? [item.area] : [];
  return {
    id: item.id,
    owner_id: uid,
    name: item.name,
    remark: item.note,
    // Every typed line, where there is one; older items only have the matches.
    locations: item.locationEntries?.length ? item.locationEntries : item.locations?.length ? item.locations.map((location) => JSON.stringify(location)) : area,
    categories,
    price,
    price_unit: price === null ? null : "person",
    website_url: item.website || null,
    ...(item.duration ? { duration: item.duration } : {}),
    recommendation: "recommend",
    notion_photo_urls: item.photo ? [item.photo] : [],
  };
}

// The row an earlier attempt would have written for this idea.
function sameIdea(item: LocalItem, row: Row, uid: string) {
  const mine = toRow(item, uid);
  const list = (value: unknown) => (Array.isArray(value) ? value : []);
  return String(row.remark || "") === item.note
    && String(row.website_url || "") === String(mine.website_url || "")
    && Number(row.price || 0) === Number(mine.price || 0)
    && list(row.categories).join("|") === list(mine.categories).join("|")
    && list(row.locations).length === list(mine.locations).length;
}

function renameIdea(data: LocalData, from: string, to: string) {
  return {
    saved: [...new Set(data.saved.map((id) => (id === from ? to : id)))],
    visits: data.visits.map((visit) => (visit.itemId === from ? { ...visit, itemId: to } : visit)),
  };
}

// Sends ideas that only exist on this device.
async function uploadIdeas(store: Store, remote: Remote, uid: string, rows: Row[], errors: string[]) {
  for (const queued of store.read().items.filter((item) => !item.draft && !((item.holdUntil || 0) > Date.now()))) {
    try {
      let snapshot = store.read();
      let item = snapshot.items.find((candidate) => candidate.id === queued.id);
      if (!item) continue;
      // Older versions used their own ids, and may already have sent this idea.
      if (!isUuid(item.id)) {
        const name = item.name.trim().toLowerCase();
        const twin = rows.find((row) => row.name.trim().toLowerCase() === name);
        if (twin && !item.uploadAnyway && !sameIdea(item, twin, uid)) {
          const state = snapshot.state!;
          save(store, { state: { ...state, conflicts: { ...state.conflicts, [item.id]: { name: item.name, reason: "duplicate-name" } } } });
          continue;
        }
        const id = twin && !item.uploadAnyway ? twin.id : newId();
        const oldId = item.id;
        item = { ...item, id };
        // Store the new id before sending, so a retry cannot create a second row.
        const state = snapshot.state!;
        const conflicts = { ...state.conflicts };
        delete conflicts[oldId];
        save(store, { ...renameIdea(snapshot, oldId, id), items: snapshot.items.map((candidate) => (candidate.id === oldId ? item! : candidate)), state: { ...state, conflicts, renamed: { ...state.renamed, [oldId]: id } } });
      }
      const id = item.id;
      const row = rows.find((candidate) => candidate.id === id) || await remote.insertActivity(toRow(item, uid));
      if (!rows.some((candidate) => candidate.id === row.id)) rows.push(row);
      // Only now, with the server's confirmation, remove the local copy. The
      // cache is allowed to fail: the server has the row.
      store.write({ rows: [...rows] });
      snapshot = store.read();
      save(store, { items: snapshot.items.filter((candidate) => candidate.id !== id) });
    } catch (error) {
      errors.push(`“${queued.name}”: ${message(error)}`);
    }
  }
}

// Deletes ideas the person deleted, with their favourite and photos.
async function deleteIdeas(store: Store, remote: Remote, rows: Row[], errors: string[]) {
  for (const id of store.read().deletions) {
    try {
      const photos = await remote.listPhotos(id);
      if (rows.some((row) => row.id === id)) {
        await remote.setSaved(id, false);
        await remote.deleteActivity(id);
        rows.splice(rows.findIndex((row) => row.id === id), 1);
        store.write({ rows: [...rows] });
      }
      const snapshot = store.read();
      const state = snapshot.state!;
      const base = { ...state.base };
      const conflicts = { ...state.conflicts };
      delete base[id];
      delete conflicts[id];
      save(store, {
        deletions: snapshot.deletions.filter((value) => value !== id),
        removals: [...new Set([...snapshot.removals, ...photos])],
        state: { ...state, base, conflicts },
      });
    } catch (error) {
      errors.push(`Deleting an idea: ${message(error)}`);
    }
  }
}

// A cleared visit starts over, so an earlier one here is sent in its place.
function restart(state: SyncState, id: string, patch: RowPatch): SyncState {
  const known = state.base[id];
  if (patch.visited_at !== null || !known) return state;
  return { ...state, base: { ...state.base, [id]: { date: null, note: "", rec: known.rec, paths: [], fav: known.fav } } };
}

// Sends changes to stored ideas.
async function sendEdits(store: Store, remote: Remote, rows: Row[], errors: string[]) {
  for (const [id, patch] of Object.entries(store.read().edits)) {
    try {
      const index = rows.findIndex((row) => row.id === id);
      if (index >= 0) {
        rows[index] = await remote.updateActivity(id, patch);
        store.write({ rows: [...rows] });
      }
      const snapshot = store.read();
      const edits = { ...snapshot.edits };
      // Changed again while it was on its way: send it once more next time.
      if (JSON.stringify(edits[id]) === JSON.stringify(patch)) delete edits[id];
      save(store, { edits, state: restart(snapshot.state!, id, patch) });
    } catch (error) {
      errors.push(`“${rows.find((row) => row.id === id)?.name || "Idea"}”: ${message(error)}`);
    }
  }
}

// Remembers ideas that disappeared from the server while visits or favourites
// here still refer to them, and drops copies of the server's own visits.
function noteGone(snapshot: Snapshot, previous: Row[], rows: Row[], visits: StoredVisit[]) {
  const now = new Set(rows.map((row) => row.id));
  const gone = { ...snapshot.gone };
  const missing = new Set(previous.filter((row) => !now.has(row.id) && !snapshot.deletions.includes(row.id)).map((row) => row.id));
  const kept = visits.filter((visit) => !(missing.has(visit.itemId) && isMirror(visit)));
  for (const row of previous) {
    if (missing.has(row.id) && (kept.some((visit) => visit.itemId === row.id) || snapshot.saved.includes(row.id))) gone[row.id] = row;
  }
  for (const id of Object.keys(gone)) if (now.has(id)) delete gone[id];
  return { gone, visits: kept, missing };
}

// Deletes photos the person removed. An entry stays queued until the server has
// confirmed both that no idea refers to the photo and that the object is gone.
async function deleteRemovedPhotos(store: Store, remote: Remote, uid: string, rows: Row[], errors: string[]) {
  for (const entry of store.read().removals) {
    const path = removalPath(uid, entry);
    const done = () => save(store, { removals: store.read().removals.filter((value) => value !== entry) });
    try {
      // Never outside this user's own folder, and not while a visit still shows it.
      if (!ownPath(uid, path) || isShown(uid, store.read().visits, path)) {
        done();
        continue;
      }
      for (const [index, row] of rows.entries()) {
        if (!row.photo_paths?.includes(path)) continue;
        rows[index] = await remote.updateActivity(row.id, { photo_paths: row.photo_paths.filter((value) => value !== path) });
        const state = store.read().state!;
        const known = state.base[row.id];
        store.write({ rows: [...rows] });
        if (known) save(store, { state: { ...state, base: { ...state.base, [row.id]: { ...known, paths: known.paths.filter((value) => value !== path) } } } });
      }
      await remote.deletePhoto(path);
      done();
    } catch (error) {
      errors.push(`Removing a photo: ${message(error)}`);
    }
  }
}

// Photos this device knew about that were deleted from the bucket elsewhere.
async function deletedElsewhere(remote: Remote, state: SyncState, rows: Row[]) {
  const gone = new Set<string>();
  for (const row of rows) {
    for (const path of state.base[row.id]?.paths || []) {
      // If it cannot be checked, assume the photo is still there.
      if (!row.photo_paths?.includes(path) && !(await remote.photoExists(path).catch(() => true))) gone.add(path);
    }
  }
  return gone;
}

// send: false only brings the server's data in; nothing leaves the device, and
// the result says what sending would do.
export async function runSync(store: Store, remote: Remote, uid: string, { send = true } = {}): Promise<{ error: string | null; plan?: Plan; unreachable?: boolean }> {
  const errors: string[] = [];
  let unreachable = false;
  let plan: Plan | undefined;
  const stateNow = () => {
    const state = store.read().state;
    return state?.uid === uid ? state : emptyState(uid);
  };
  try {
    const previous = store.read().state?.uid === uid ? store.read().rows : [];
    save(store, { state: stateNow() });
    const [rows, savedIds] = await Promise.all([remote.listActivities(), remote.listSaved()]);
    // A cache for offline use. A full browser must not stop the sync.
    store.write({ rows: [...rows] });
    if (send) {
      await uploadIdeas(store, remote, uid, rows, errors);
      await deleteIdeas(store, remote, rows, errors);
      await sendEdits(store, remote, rows, errors);
      await deleteRemovedPhotos(store, remote, uid, rows, errors);
    }
    const gone = await deletedElsewhere(remote, stateNow(), rows);

    const snapshot = store.read();
    // Anything saved under an old id while its idea was being uploaded.
    let visits = snapshot.visits, saved = snapshot.saved;
    for (const [from, to] of Object.entries(stateNow().renamed || {})) ({ visits, saved } = renameIdea({ items: [], visits, saved }, from, to));
    // A removal still waiting must not bring the photo back.
    const queued = new Set(snapshot.removals.map((entry) => removalPath(uid, entry)));
    // Waiting edits and deletions count as done, so nothing undoes them.
    const view = rows.filter((row) => !snapshot.deletions.includes(row.id))
      .map((row): Row => ({ ...row, ...snapshot.edits[row.id] }))
      .map((row) => (row.photo_paths?.some((path) => queued.has(path)) ? { ...row, photo_paths: row.photo_paths.filter((path) => !queued.has(path)) } : row));
    const noted = noteGone(snapshot, previous, rows, visits);
    const data = { items: snapshot.items, saved, visits: reconcileImportedVisits(noted.visits, view) };
    let before = stateNow();
    for (const [id, patch] of Object.entries(snapshot.edits)) before = restart(before, id, patch);
    // An idea that comes back is taken in afresh.
    for (const id of noted.missing) {
      const base = { ...before.base };
      delete base[id];
      before = { ...before, base };
    }
    const merged = mergeRemote(data, before, view, savedIds, gone);
    // Nothing is "changed in two places" until something is going to be sent.
    save(store, { gone: noted.gone, visits: merged.data.visits, saved: merged.data.saved, state: send ? merged.state : { ...merged.state, conflicts: before.conflicts } });
    if (!send) {
      const after = store.read();
      plan = planSync(after, stateNow(), view, savedIds);
      return { error: null, plan };
    }

    for (const push of merged.pushes) {
      const name = rows.find((row) => row.id === push.id)?.name || push.id;
      try {
        if (push.visit) {
          const { patch, uploads } = push.visit;
          const base = { ...push.visit.base };
          const refused: Record<string, string> = {};
          let failed = false;
          // One photo at a time: a bad one must not hold back the others, or
          // the date and note.
          for (const upload of uploads) {
            try {
              // Its file could not be read; keep it waiting rather than sending nothing.
              if (!upload.dataUrl) throw new Error("the photo could not be read on this device");
              await remote.uploadPhoto(upload.path, upload.dataUrl);
            } catch (error) {
              if (error instanceof PhotoRefused) refused[upload.path] = message(error);
              else failed = true;
              errors.push(`Photo for “${name}”: ${message(error)}`);
            }
          }
          if (patch.photo_paths) {
            if (failed) {
              // Leave the server's list alone until every photo has arrived.
              const current = rows.find((row) => row.id === push.id)?.photo_paths || [];
              delete patch.photo_paths;
              base.paths = current;
              base.photosFrom = undefined;
            } else if (Object.keys(refused).length) {
              patch.photo_paths = patch.photo_paths.filter((path) => !refused[path]);
              base.paths = patch.photo_paths;
              if (!patch.photo_paths.length) delete patch.photo_paths;
            }
          }
          if (Object.keys(patch).length) {
            const row = await remote.updateActivity(push.id, patch);
            rows[rows.findIndex((candidate) => candidate.id === push.id)] = row;
            store.write({ rows: [...rows] });
          }
          const current = stateNow();
          save(store, { state: { ...current, refused: { ...current.refused, ...refused }, base: { ...current.base, [push.id]: { ...base, fav: current.base[push.id]?.fav ?? false } } } });
        } else if (push.favourite !== undefined) {
          await remote.setSaved(push.id, push.favourite);
          const current = stateNow();
          save(store, { state: { ...current, base: { ...current.base, [push.id]: { ...current.base[push.id], fav: push.favourite } } } });
        }
      } catch (error) {
        errors.push(`“${name}”: ${message(error)}`);
      }
    }
  } catch (error) {
    errors.push(message(error));
    unreachable = error instanceof Unreachable;
    if (!send) return { error: errors[0], unreachable };
  }

  const state = stateNow();
  const error = errors.length ? errors[0] + (errors.length > 1 ? ` (and ${errors.length - 1} more)` : "") : null;
  store.write({ state: error
    ? { ...state, lastError: error, failures: state.failures + 1 }
    : { ...state, lastError: undefined, failures: 0, lastSyncedAt: new Date().toISOString() } });
  return unreachable ? { error, unreachable } : { error };
}
