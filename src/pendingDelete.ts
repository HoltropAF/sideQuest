// A delete waits a few seconds before it happens, so it can be undone. Until
// then nothing is changed or sent: the thing is only hidden. It is stored, so
// closing the app finishes the delete the next time it opens.
import { removeIdeaRecords, removeVisit, type RowPatch } from "./edits";
import { read, write } from "./storage";
import type { LocalItem, Row } from "./sync/merge";
import type { StoredVisit } from "./visits";

export const UNDO_MS = 5000;
export const PENDING_KEY = "sq-pending-delete";

export type PendingDelete =
  | { kind: "draft"; id: string; label: string }
  | { kind: "visit"; id: string; label: string; builtIn: boolean }
  // Several memories selected, deleted and undone together.
  | { kind: "visits"; visits: Array<{ id: string; builtIn: boolean }>; label: string }
  // remote: whether the deletion also has to be sent to Supabase.
  | { kind: "idea"; id: string; label: string; remote: boolean }
  // Several ideas selected in a list, deleted and undone together.
  | { kind: "ideas"; ideas: Array<{ id: string; remote: boolean }>; label: string };

// The ideas (or draft) a pending delete hides.
export const hiddenIds = (pending: PendingDelete | null): string[] =>
  !pending || pending.kind === "visit" || pending.kind === "visits" ? [] : pending.kind === "ideas" ? pending.ideas.map((idea) => idea.id) : [pending.id];

// The visits a pending delete hides.
export const hiddenVisitIds = (pending: PendingDelete | null): string[] =>
  pending?.kind === "visit" ? [pending.id] : pending?.kind === "visits" ? pending.visits.map((visit) => visit.id) : [];

export type Changes = {
  items?: LocalItem[];
  saved?: string[];
  visits?: StoredVisit[];
  removals?: string[];
  edits?: Record<string, RowPatch>;
  deletions?: string[];
  // Visits deleted by hand, so other devices may delete them too.
  visitsGone?: string[];
};

const KEYS: Record<keyof Changes, string> = { items: "sq-items", saved: "sq-saved", visits: "sq-visits", removals: "sq-photo-removals", edits: "sq-idea-edits", deletions: "sq-deleted-ideas", visitsGone: "sq-visits-gone" };

// Does the delete from what is stored now, in one write. null when storage refuses.
export function commitDelete(pending: PendingDelete): Changes | null {
  const items = read<LocalItem[]>(KEYS.items, []);
  const visits = read<StoredVisit[]>(KEYS.visits, []);
  const removals = read<string[]>(KEYS.removals, []);
  const edits = read<Record<string, RowPatch>>(KEYS.edits, {});
  const goneNow = (ids: string[]) => [...new Set([...read<string[]>(KEYS.visitsGone, []), ...ids])];
  let changes: Changes = {};
  if (pending.kind === "draft") changes = { items: items.filter((item) => item.id !== pending.id) };
  if (pending.kind === "visit" || pending.kind === "visits") {
    const rows = read<Row[]>("sq-remote-rows", []);
    const chosen = (pending.kind === "visits" ? pending.visits : [pending]).flatMap(({ id, builtIn }) => {
      const visit = visits.find((candidate) => candidate.id === id);
      return visit ? [{ visit, builtIn }] : [];
    });
    const records = chosen.reduce((left, { visit, builtIn }) => {
      const stored = rows.find((row) => row.id === visit.itemId);
      return removeVisit(left, visit, stored && { ...stored, ...left.edits[stored.id] }, builtIn);
    }, { visits, removals, edits });
    if (chosen.length) changes = { ...records, visitsGone: goneNow(chosen.map(({ visit }) => visit.id)) };
  }
  if (pending.kind === "idea" || pending.kind === "ideas") {
    const ideas = pending.kind === "ideas" ? pending.ideas : [pending];
    const ids = new Set(ideas.map((idea) => idea.id));
    const records = ideas.reduce((left, idea) => removeIdeaRecords(left, idea.id), { visits, removals, edits });
    const deletions = read<string[]>(KEYS.deletions, []);
    changes = {
      ...records,
      visitsGone: goneNow(visits.filter((visit) => ids.has(visit.itemId)).map((visit) => visit.id)),
      items: items.filter((item) => !ids.has(item.id)),
      saved: read<string[]>(KEYS.saved, []).filter((id) => !ids.has(id)),
      deletions: [...new Set([...deletions, ...ideas.filter((idea) => idea.remote).map((idea) => idea.id)])],
    };
  }
  const entries = Object.fromEntries(Object.entries(changes).map(([name, value]) => [KEYS[name as keyof Changes], value]));
  return write({ ...entries, [PENDING_KEY]: null }) ? changes : null;
}
