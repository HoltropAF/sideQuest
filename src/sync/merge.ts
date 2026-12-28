// Pure merge rules between what is on this device and what is in Supabase.
//
// For every stored idea we remember the "base": the values this device last
// knew the server to have. Comparing this device and the server against it
// shows who changed what, so no operation log is needed: whatever still differs
// from the base is waiting to be sent, and sending it twice gives the same result.
//
// - Only the server changed: take the server's values.
// - Only this device changed: send them.
// - Both changed: keep this device's values, send them, and flag it.
import { hashPhoto } from "../photoHash";
import { LOCAL_PHOTO, photoData } from "../photoStore";
import { cleanImportedNote, isVisit, REMOTE_PHOTO, visitPhotos, type StoredVisit } from "../visits";

export type Row = {
  id: string;
  name: string;
  remark?: string | null;
  personal_note?: string | null;
  recommendation?: string | null;
  visited_at?: string | null;
  photo_paths?: string[] | null;
  [column: string]: unknown;
};

export type LocalItem = {
  // Just imported: not sent before this time.
  holdUntil?: number;
  id: string;
  kind: "activity" | "food";
  name: string;
  category: string;
  area: string;
  note: string;
  tags?: string;
  price?: string;
  duration?: string;
  website?: string;
  photo?: string;
  locations?: unknown[];
  locationEntries?: string[];
  draft?: boolean;
  syncPending?: boolean;
  // Send even though Supabase has a different idea with the same name.
  uploadAnyway?: boolean;
};

export type LocalData = { items: LocalItem[]; saved: string[]; visits: StoredVisit[]; removals?: string[]; deletions?: string[]; edits?: Record<string, object> };

type Recommendation = "recommend" | "not-recommend" | null;
type ServerVisit = { date: string | null; note: string; rec: Recommendation; paths: string[] };
export type Base = ServerVisit & { noteFrom?: string; photosFrom?: string; fav: boolean };
export type Conflict = { name: string; reason: "visit" | "duplicate-name"; server?: ServerVisit };
export type SyncState = {
  uid: string;
  base: Record<string, Base>;
  conflicts: Record<string, Conflict>;
  lastSyncedAt?: string;
  lastError?: string;
  failures: number;
  // Photos the server will not accept, by path, with the reason. They stay here.
  refused?: Record<string, string>;
  // Old on-device ids that were given a new one when uploaded.
  renamed?: Record<string, string>;
};

type Patch = {
  visited_at?: string;
  personal_note?: string | null;
  recommendation?: string;
  photo_paths?: string[];
  remark?: string;
};
type Upload = { path: string; dataUrl: string };
type Push = {
  id: string;
  visit?: { patch: Patch; uploads: Upload[]; base: Omit<Base, "fav"> };
  favourite?: boolean;
};

export const emptyState = (uid: string): SyncState => ({ uid, base: {}, conflicts: {}, failures: 0 });
const emptyBase = (): Base => ({ date: null, note: "", rec: null, paths: [], fav: false });

export { REMOTE_PHOTO };


export function photoPath(uid: string, id: string, photo: string): string {
  if (photo.startsWith(REMOTE_PHOTO)) return photo.slice(REMOTE_PHOTO.length);
  // Kept in the photo store: its name there is its name in Supabase.
  if (photo.startsWith(LOCAL_PHOTO)) return `${uid}/${id}/${photo.slice(LOCAL_PHOTO.length)}`;
  const type = /^data:image\/(\w+)/.exec(photo)?.[1];
  return `${uid}/${id}/${hashPhoto(photo)}.${type === "jpeg" || !type ? "jpg" : type}`;
}

// A photo the person removed, waiting to be deleted from the bucket. A full path
// for a photo that came from Supabase; "idea/file" for one taken on this device,
// whose user folder is only known once signed in.
export const removalEntry = (id: string, photo: string) => photoPath("", id, photo).replace(/^\//, "");
export const removalPath = (uid: string, entry: string) => (entry.split("/").length === 2 ? `${uid}/${entry}` : entry);
export const ownPath = (uid: string, path: string) => Boolean(uid) && path.startsWith(`${uid}/`) && !path.split("/").includes("..");

// Whether any visit on this device still shows the photo.
export const isShown = (uid: string, visits: StoredVisit[], path: string) =>
  visits.some((visit) => [...(visit.photos || []), ...(visit.photo?.startsWith("data:") ? [visit.photo] : [])]
    .some((photo) => photoPath(uid, visit.itemId, photo) === path));

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((value) => b.includes(value));
const toRec = (value: unknown): Recommendation => (value === "recommend" || value === "not-recommend" ? value : null);

const serverVisit = (row: Row): ServerVisit => ({
  date: row.visited_at ? String(row.visited_at).slice(0, 10) : null,
  note: cleanImportedNote(row.personal_note),
  rec: toRec(row.recommendation),
  paths: row.photo_paths || [],
});

// Supabase holds one visit per idea: the latest one that has a date.
function latestVisit(visits: StoredVisit[], id: string): StoredVisit | undefined {
  return visits
    .filter((visit) => visit.itemId === id && visit.date && isVisit(visit) && !visit.localOnly)
    .reduce<StoredVisit | undefined>((best, visit) => (!best || visit.date >= best.date ? visit : best), undefined);
}

type LocalVisit = ServerVisit & { visitId: string; rawNote: string; photos: string[] };

type Refused = SyncState["refused"];

function localVisit(uid: string, id: string, visit: StoredVisit, refused: Refused = {}): LocalVisit {
  // Only photos held here or in the bucket, and not ones the server turned down.
  const photos = visitPhotos(visit)
    .filter((photo) => /^(data|sb|idb):/.test(photo) && !refused[photoPath(uid, id, photo)]);
  return {
    visitId: visit.id,
    date: visit.date,
    note: cleanImportedNote(visit.note),
    rawNote: (visit.note || "").trim(),
    rec: visit.wouldAgain === "yes" ? "recommend" : visit.wouldAgain === "no" ? "not-recommend" : null,
    photos,
    paths: [...new Set(photos.map((photo) => photoPath(uid, id, photo)))],
  };
}

// An empty value on this device only counts when it was cleared on the very
// visit that the server's value came from. Otherwise it means "nothing to add".
function differs(local: LocalVisit, known: ServerVisit, from: { noteFrom?: string; photosFrom?: string }) {
  return {
    date: local.date !== known.date,
    note: local.note !== known.note && (local.note !== "" || local.visitId === from.noteFrom),
    rec: local.rec !== null && local.rec !== known.rec,
    paths: !sameSet(local.paths, known.paths) && (local.paths.length > 0 || local.visitId === from.photosFrom),
  };
}
const anyDiff = (d: ReturnType<typeof differs>) => d.date || d.note || d.rec || d.paths;

const visitPending = (uid: string, id: string, visits: StoredVisit[], base: Base | undefined, refused?: Refused) => {
  const visit = latestVisit(visits, id);
  return Boolean(visit) && anyDiff(differs(localVisit(uid, id, visit!, refused), base || emptyBase(), base || {}));
};
const favouritePending = (id: string, saved: string[], base: Base | undefined) =>
  saved.includes(id) !== Boolean(base?.fav);

function applyServerVisit(uid: string, visits: StoredVisit[], id: string, server: ServerVisit, base: Base): { visits: StoredVisit[]; visitId: string } {
  const date = server.date!;
  const previous = visits.find((visit) => visit.itemId === id && (visit.id === base.noteFrom || visit.id === `imported-${id}`));
  // Same date: the same visit. An earlier date than before: a correction of it.
  const target = visits.find((visit) => visit.itemId === id && visit.date === date && isVisit(visit))
    || (previous && base.date && previous.date === base.date && date < base.date ? previous : undefined);
  const wouldAgain = server.rec === "recommend" ? "yes" : server.rec === "not-recommend" ? "no" : "";
  const photosFor = (current: string[]) => {
    const local = new Map(current.map((photo) => [photoPath(uid, id, photo), photo]));
    // A photo held on this device is never dropped just because the server's
    // list changed. Ones deleted from the bucket were taken out before this.
    const extra = current.filter((photo) => /^(data|idb):/.test(photo) && !server.paths.includes(photoPath(uid, id, photo)));
    return [...server.paths.map((path) => local.get(path) || REMOTE_PHOTO + path), ...extra];
  };
  if (target) {
    const next: StoredVisit = {
      ...target,
      date,
      // Empty on the server only counts if it was cleared on the visit it came from.
      note: (server.note || (base.note && target.id === base.noteFrom)) && server.note !== cleanImportedNote(target.note) ? server.note : target.note,
      wouldAgain: server.rec ? wouldAgain : target.wouldAgain,
      photos: server.paths.length || (base.paths.length && target.id === base.photosFrom) ? photosFor(target.photos || []) : target.photos,
    };
    return { visits: visits.map((visit) => (visit.id === target.id ? next : visit)), visitId: target.id };
  }
  const visitId = visits.some((visit) => visit.id === `imported-${id}`) ? `imported-${id}-${date}` : `imported-${id}`;
  const added: StoredVisit = { id: visitId, itemId: id, date, rating: 0, note: server.note, wouldAgain, photos: photosFor([]), visitStatus: "visited" };
  return { visits: [...visits, added], visitId };
}

// An exact copy of what the server held, with nothing the person added here.
export const isMirror = (visit: StoredVisit) => visit.id.startsWith("imported-") && !visit.rating && !visit.companions
  && !visit.highlight && !visit.actualSpend && !visit.privateNote && (visit.photos || []).every((photo) => photo.startsWith(REMOTE_PHOTO));

// The server's visit went away or moved back to an earlier one: it was deleted
// on another device. Drop a mere copy of it; keep anything more, but never send
// it back.
function retireVisit(visits: StoredVisit[], id: string, server: ServerVisit, known: Base): StoredVisit[] {
  if (!known.date || (server.date && server.date >= known.date)) return visits;
  // An earlier date with no visit of its own here is a corrected date instead.
  if (server.date && !visits.some((visit) => visit.itemId === id && visit.date === server.date)) return visits;
  return visits.flatMap((visit) => {
    if (visit.itemId !== id || visit.date !== known.date) return [visit];
    return isMirror(visit) ? [] : [{ ...visit, localOnly: true }];
  });
}

// Takes in what the server has and lists what still has to be sent to it.
// gone: photos that no longer exist in the bucket, so were removed on a device.
export function mergeRemote(data: LocalData, state: SyncState, rows: Row[], savedIds: string[], gone: ReadonlySet<string> = new Set()) {
  const uid = state.uid;
  let visits = data.visits;
  let saved = data.saved;
  const base = { ...state.base };
  const conflicts = { ...state.conflicts };
  const pushes: Push[] = [];
  const remoteSaved = new Set(savedIds);

  for (const row of rows) {
    const id = row.id;
    let known: Base = base[id] || emptyBase();
    const server = serverVisit(row);
    const deleted = known.paths.filter((path) => gone.has(path) && !server.paths.includes(path));
    if (deleted.length) {
      const stays = (photo: string) => !deleted.includes(photoPath(uid, id, photo));
      visits = visits.map((visit) => (visit.itemId === id && visit.photos?.some((photo) => !stays(photo)) ? { ...visit, photos: visit.photos.filter(stays) } : visit));
      known = { ...known, paths: known.paths.filter((path) => !deleted.includes(path)) };
    }
    const changedThere = server.date !== known.date || server.note !== known.note || server.rec !== known.rec || !sameSet(server.paths, known.paths);
    let mine = latestVisit(visits, id);
    // First time for this idea on this device: photos already in Supabase are
    // added to the local visit, so sending its own does not unlink them.
    if (!base[id] && mine && server.paths.length && localVisit(uid, id, mine, state.refused).photos.length) {
      const have = new Set(localVisit(uid, id, mine).paths);
      const missing = server.paths.filter((path) => !have.has(path)).map((path) => REMOTE_PHOTO + path);
      if (missing.length) {
        const joined = { ...mine, photos: [...(mine.photos || []), ...missing] };
        visits = visits.map((visit) => (visit === mine ? joined : visit));
        mine = joined;
      }
    }
    const local = mine && localVisit(uid, id, mine, state.refused);
    const changedHere = Boolean(local) && anyDiff(differs(local!, known, known));

    if (changedThere && !changedHere) visits = retireVisit(visits, id, server, known);

    if (changedThere) {
      const match = local && visits.find((visit) => visit.itemId === id && visit.date === server.date && cleanImportedNote(visit.note) === server.note);
      if (!changedHere) {
        if (server.date) {
          const applied = applyServerVisit(uid, visits, id, server, known);
          visits = applied.visits;
          known = { ...server, noteFrom: applied.visitId, photosFrom: applied.visitId, fav: known.fav };
        } else {
          known = { ...server, fav: known.fav };
        }
      } else if (!anyDiff(differs(local!, server, known))) {
        known = { ...server, noteFrom: local!.note === server.note ? local!.visitId : undefined, photosFrom: sameSet(local!.paths, server.paths) ? local!.visitId : undefined, fav: known.fav };
      } else if (!match && (server.date || server.paths.length || (base[id] && server.note))) {
        conflicts[id] = { name: row.name, reason: "visit", server };
      }
    }

    const latest = latestVisit(visits, id);
    if (latest) {
      const view = localVisit(uid, id, latest, state.refused);
      if (anyDiff(differs(view, known, known))) {
        // Compare with what the server has now, so nothing else is overwritten.
        const change = differs(view, server, known);
        const patch: Patch = {};
        if (change.date) patch.visited_at = view.date!;
        if (change.note) patch.personal_note = view.rawNote || null;
        if (change.rec) patch.recommendation = view.rec!;
        if (change.paths) patch.photo_paths = view.paths;
        // A note on a never-visited idea describes the idea. Keep it in remark.
        const description = String(row.personal_note || "");
        const remark = String(row.remark || "");
        if (change.note && !server.date && description && description !== remark) patch.remark = [remark, description].filter(Boolean).join("\n\n");
        const note = change.note ? view.note : server.note;
        const paths = change.paths ? view.paths : server.paths;
        pushes.push({
          id,
          visit: {
            patch,
            uploads: change.paths ? view.photos.filter((photo) => !photo.startsWith(REMOTE_PHOTO)).map((photo) => ({ path: photoPath(uid, id, photo), dataUrl: photoData(photo) || "" })).filter((upload) => !server.paths.includes(upload.path)) : [],
            base: {
              date: view.date, note, paths, rec: change.rec ? view.rec : server.rec,
              noteFrom: note === view.note ? view.visitId : undefined,
              photosFrom: sameSet(paths, view.paths) ? view.visitId : undefined,
            },
          },
        });
      }
    }

    const here = saved.includes(id);
    const there = remoteSaved.has(id);
    if (here !== known.fav) {
      if (here !== there) pushes.push({ id, favourite: here });
      else known = { ...known, fav: here };
    } else if (there !== known.fav) {
      saved = there ? [...saved, id] : saved.filter((value) => value !== id);
      known = { ...known, fav: there };
    }
    base[id] = known;
  }

  return { data: { ...data, visits, saved }, state: { ...state, base, conflicts }, pushes };
}

export type Plan = { ideas: number; visits: number; favourites: number; photos: number; changed: number };

// What a sync would send, worked out without sending anything.
export function planSync(data: LocalData, state: SyncState, rows: Row[], savedIds: string[]): Plan {
  const onServer = new Set(rows.map((row) => row.id));
  const ideas = data.items.filter((item) => !item.draft && !onServer.has(item.id));
  // Count the visits and favourites of ideas that are still to be uploaded too.
  const all: Row[] = [...rows, ...ideas.map((item) => ({ id: item.id, name: item.name, remark: item.note }))];
  const { pushes } = mergeRemote(data, state, all, savedIds);
  const visits = pushes.filter((push) => push.visit);
  return {
    ideas: ideas.length,
    visits: visits.length,
    favourites: pushes.filter((push) => push.favourite !== undefined).length,
    photos: visits.reduce((total, push) => total + push.visit!.uploads.length, 0),
    // Ideas where Supabase already holds a visit that would be written over.
    changed: visits.filter((push) => {
      const row = rows.find((candidate) => candidate.id === push.id);
      return Boolean(row?.visited_at) && Object.keys(push.visit!.patch).length > 0;
    }).length,
  };
}

// Changes waiting to be sent, and changes that can never be sent because they
// belong to built-in ideas, drafts, undated or older visits.
export function countPending(data: LocalData, state: SyncState, rowIds: string[]) {
  const ids = new Set(rowIds);
  const waiting = new Set(data.items.filter((item) => !item.draft && !((item.holdUntil || 0) > Date.now()) && !ids.has(item.id)).map((item) => item.id));
  for (const id of ids) {
    if (visitPending(state.uid, id, data.visits, state.base[id], state.refused) || favouritePending(id, data.saved, state.base[id])) waiting.add(id);
  }
  const syncable = new Set([...ids, ...waiting]);
  const latest = new Set([...syncable].map((id) => latestVisit(data.visits, id)?.id));
  const localFavourites = data.saved.filter((id) => !syncable.has(id)).length;
  const localOnly = localFavourites
    // Untouched undated notes came from Supabase, so they are not "only here".
    + data.visits.filter((visit) => isVisit(visit) && !latest.has(visit.id) && !(visit.id.startsWith("imported-") && !visit.date && !visit.wouldAgain && !visit.rating)).length;
  for (const id of data.deletions || []) waiting.add(id);
  for (const id of Object.keys(data.edits || {})) waiting.add(id);
  return { waiting: waiting.size + (data.removals?.length || 0), localOnly, localFavourites };
}
