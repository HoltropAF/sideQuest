import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabase";
import { read, write } from "../storage";
import type { StoredVisit } from "../visits";
import { photoData } from "../photoStore";
import { retryDelay, runSync, type Snapshot, type Store } from "./engine";
import type { Plan } from "./merge";
import { countPending, REMOTE_PHOTO, type LocalItem, type Row, type SyncState } from "./merge";
import { PHOTO_BUCKET, supabaseRemote } from "./remote";
import { syncVisits, visitsWaiting, type VisitState, type VisitStore } from "./visitSync";

const KEYS = { items: "sq-items", saved: "sq-saved", visits: "sq-visits", rows: "sq-remote-rows", state: "sq-sync", removals: "sq-photo-removals", edits: "sq-idea-edits", deletions: "sq-deleted-ideas", gone: "sq-gone-ideas" } as const;
const APPROVAL_KEY = "sq-sync-approved";
// Whether this account may send from this device: asked once, before anything goes.
type Approval = { uid: string; answer: "yes" | "later" } | null;
type FirstSync = Plan & { memories: number; removals: number; edits: number; deletions: number };

const syncStore = (onChange: (changes: Partial<Snapshot>) => void): Store => ({
  read: () => ({
    items: read<LocalItem[]>(KEYS.items, []),
    saved: read<string[]>(KEYS.saved, []),
    visits: read<StoredVisit[]>(KEYS.visits, []),
    rows: read<Row[]>(KEYS.rows, []),
    state: read<SyncState | null>(KEYS.state, null),
    removals: read<string[]>(KEYS.removals, []),
    edits: read<Snapshot["edits"]>(KEYS.edits, {}),
    deletions: read<string[]>(KEYS.deletions, []),
    gone: read<Snapshot["gone"]>(KEYS.gone, {}),
  }),
  write(changes) {
    const entries = Object.fromEntries(Object.entries(changes).map(([name, value]) => [KEYS[name as keyof Snapshot], value]));
    if (!write(entries)) {
      // The server copy is only a cache: still show it when it cannot be kept.
      if (changes.rows && Object.keys(changes).length === 1) onChange(changes);
      return false;
    }
    onChange(changes);
    return true;
  },
});

const VISIT_STATE = "sq-visit-sync", VISITS_GONE = "sq-visits-gone";
const visitStore = (onChange: (changes: Partial<Snapshot>) => void): VisitStore => ({
  read: () => ({ visits: read<StoredVisit[]>(KEYS.visits, []), state: read<SyncState | null>(KEYS.state, null), visitState: read<VisitState | null>(VISIT_STATE, null), visitsGone: read<string[]>(VISITS_GONE, []) }),
  write({ visitState, visitsGone, visits, state }) {
    const shown = { ...(visits ? { visits } : {}), ...(state ? { state } : {}) };
    if (!write({ ...(visits ? { [KEYS.visits]: visits } : {}), ...(state ? { [KEYS.state]: state } : {}), ...(visitState ? { [VISIT_STATE]: visitState } : {}), ...(visitsGone ? { [VISITS_GONE]: visitsGone } : {}) })) return false;
    if (Object.keys(shown).length) onChange(shown);
    return true;
  },
});
// All visits that would go the first time: everything but plain copies of what is there.
const unsent = (visits: StoredVisit[], uid: string) => {
  const known = read<VisitState | null>(VISIT_STATE, null);
  return known?.uid === uid && known.off ? 0 : visitsWaiting(visits, known?.uid === uid ? known : { uid, base: {} }, []);
};

// What to do about an error, in plain words.
function nextStep(error: string): string {
  if (/storage is full/i.test(error)) return "Free some space on this device, then tap Sync now.";
  if (/fetch|network|connection|timeout|offline/i.test(error)) return "Check your connection. SideQuest also tries again by itself.";
  if (/jwt|token|not authori|row-level|permission/i.test(error)) return "Disconnect, sign in again and tap Sync now.";
  return "Tap Sync now to try again. If it keeps happening, download a backup.";
}

type SyncStatus = { tone: "local" | "busy" | "waiting" | "error" | "ok"; label: string; detail: string };

export function useSync({ uid, data, rows, state, onChange }: {
  uid: string | null;
  data: { items: LocalItem[]; saved: string[]; visits: StoredVisit[]; removals: string[]; edits: Snapshot["edits"]; deletions: string[] };
  rows: Row[];
  state: SyncState | null;
  onChange: (changes: Partial<Snapshot>) => void;
}) {
  const [syncing, setSyncing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const changed = useRef(onChange);
  changed.current = onChange;
  const user = useRef(uid);
  user.current = uid;
  const running = useRef(false);
  const again = useRef(false);
  const retry = useRef<number | undefined>(undefined);
  const [approval, setApproval] = useState<Approval>(() => read<Approval>(APPROVAL_KEY, null));
  const [plan, setPlan] = useState<FirstSync | null>(null);
  const answer = useCallback((next: Approval) => {
    write({ [APPROVAL_KEY]: next });
    setApproval(next);
  }, []);

  const syncNow = useCallback(async () => {
    const id = user.current;
    if (!id || !navigator.onLine) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    window.clearTimeout(retry.current);
    setSyncing(true);
    const store = syncStore((changes) => changed.current(changes));
    const work = async () => {
      const remote = supabaseRemote(supabase, id);
      const approved = () => {
        const current = read<Approval>(APPROVAL_KEY, null);
        return current?.uid === id && current.answer === "yes";
      };
      const everything = async () => {
        const result = await runSync(store, remote, id);
        if (result.unreachable) return result;
        const visits = await syncVisits(visitStore((changes) => changed.current(changes)), remote, id);
        return { ...result, error: result.error || visits.error };
      };
      if (approved()) return everything();
      // Not yet allowed to send: bring data in and work out what would go.
      const result = await runSync(store, remote, id, { send: false });
      if (!result.plan) return result;
      const waiting = store.read();
      const next = { ...result.plan, memories: unsent(waiting.visits, id), removals: waiting.removals.length, edits: Object.keys(waiting.edits).length, deletions: waiting.deletions.length };
      if (next.ideas + next.visits + next.memories + next.favourites + next.photos + next.removals + next.edits + next.deletions) {
        if (!approved()) setPlan(next);
        return result;
      }
      // Nothing to send, so there is nothing to ask.
      answer({ uid: id, answer: "yes" });
      return everything();
    };
    let error: string | null = null;
    try {
      // One tab at a time, where the browser can arrange that.
      const result = await (navigator.locks ? navigator.locks.request("sq-sync", work) : work());
      error = result.error;
      setUnreachable(Boolean(result.unreachable));
    } catch (thrown) {
      error = thrown instanceof Error ? thrown.message : String(thrown);
    }
    running.current = false;
    setSyncing(false);
    setFailure(error);
    if (again.current) {
      again.current = false;
      void syncNow();
    } else if (error) {
      retry.current = window.setTimeout(() => void syncNow(), retryDelay(store.read().state?.failures || 1));
    }
  }, [answer]);

  useEffect(() => {
    setPlan(null);
    if (uid) void syncNow();
    return () => window.clearTimeout(retry.current);
  }, [uid, syncNow]);

  useEffect(() => {
    const connection = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) void syncNow();
    };
    const visible = () => { if (document.visibilityState === "visible") void syncNow(); };
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [syncNow]);

  const mine = state && state.uid === uid ? state : null;
  const visitState = read<VisitState | null>(VISIT_STATE, null), fullVisits = Boolean(uid) && visitState?.uid === uid && !visitState.off;
  const counted = countPending(data, mine || { uid: uid || "", base: {}, conflicts: {}, failures: 0 }, rows.map((row) => row.id));
  // With whole visits, only favourites of built-in ideas are left on one device.
  const waiting = counted.waiting + (fullVisits ? visitsWaiting(data.visits, visitState, read<string[]>(VISITS_GONE, [])) : 0);
  // Whole visits sync, unless this account's database is known to lack their table.
  const wholeVisits = !(uid && visitState?.uid === uid && visitState.off);
  const localOnly = wholeVisits ? counted.localFavourites : counted.localOnly;
  const approved = Boolean(uid) && approval?.uid === uid && approval.answer === "yes";
  const later = Boolean(uid) && approval?.uid === uid && approval.answer === "later";

  // Send what the person just changed, after a short pause.
  useEffect(() => {
    if (!uid || !waiting) return;
    const timer = window.setTimeout(() => void syncNow(), 1000);
    return () => window.clearTimeout(timer);
  }, [uid, data.items, data.saved, data.visits, data.removals, data.edits, data.deletions, syncNow]);

  const error = failure || mine?.lastError || null;
  const queue = `${waiting} waiting to sync`;
  const held = Object.keys(mine?.refused || {}).length;
  const status: SyncStatus = !uid
    ? { tone: "local", label: "Local", detail: "Not signed in. Everything stays on this device." }
    : syncing ? { tone: "busy", label: "Syncing…", detail: waiting ? queue : "Checking Supabase" }
      : !online ? { tone: "waiting", label: "Offline", detail: !approved ? "Offline. Nothing has been sent from this device." : waiting ? `${queue} when you are back online` : "Changes will sync when you are back online" }
        : error ? { tone: "error", label: "Sync error", detail: `${approved ? `${queue}. ` : ""}Last error: ${error.replace(/[.\s]+$/, "")}. ${nextStep(error)}` }
          : !approved ? { tone: "waiting", label: "Not sending", detail: "Nothing has been sent from this device yet. Review the first sync to start." }
          : waiting ? { tone: "waiting", label: `${waiting} waiting`, detail: queue }
            : mine?.lastSyncedAt && held ? { tone: "waiting", label: "Photo kept here", detail: `Up to date, except ${held === 1 ? "1 photo that stays" : `${held} photos that stay`} on this device.` }
            : mine?.lastSyncedAt ? { tone: "ok", label: "Up to date", detail: `Up to date. Last sync ${new Date(mine.lastSyncedAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}` }
              : { tone: "waiting", label: "Not synced", detail: "Not synced yet" };

  return {
    status, syncing, localOnly, wholeVisits, approved, syncNow, waiting,
    unreachable: Boolean(uid) && unreachable,
    conflicts: mine?.conflicts || {},
    refused: Object.values(mine?.refused || {}),
    plan: uid && !approved ? plan : null,
    reviewOpen: Boolean(uid && !approved && !later && plan),
    start: () => { if (uid) { answer({ uid, answer: "yes" }); setPlan(null); void syncNow(); } },
    notNow: () => { if (uid) answer({ uid, answer: "later" }); },
    review: () => { answer(null); void syncNow(); },
    // After a restore: ask again before anything is sent.
    reset: () => { setApproval(null); setPlan(null); setFailure(null); },
  };
}

// Short-lived links for photos that only exist in the private bucket.
export function usePhotoUrls(uid: string | null, visits: StoredVisit[], extra: string[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [tick, setTick] = useState(0);
  const paths = [...new Set([...visits.flatMap((visit) => visit.photos || []), ...extra]
    .filter((photo) => photo.startsWith(REMOTE_PHOTO)).map((photo) => photo.slice(REMOTE_PHOTO.length)))].sort();
  const wanted = paths.join("\n");

  useEffect(() => {
    const refresh = () => setTick((value) => value + 1);
    const timer = window.setInterval(refresh, 50 * 60_000);
    window.addEventListener("online", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("online", refresh); };
  }, []);

  useEffect(() => {
    if (!uid || !wanted) return;
    let current = true;
    void supabase.storage.from(PHOTO_BUCKET).createSignedUrls(wanted.split("\n"), 3600).then(({ data }) => {
      if (current && data) setUrls(Object.fromEntries(data.filter((entry) => entry.signedUrl && entry.path).map((entry) => [entry.path!, entry.signedUrl!] as const)));
    });
    return () => { current = false; };
  }, [uid, wanted, tick]);

  return (photo: string): string | undefined => photo.startsWith(REMOTE_PHOTO) ? (uid ? urls[photo.slice(REMOTE_PHOTO.length)] : undefined) : photoData(photo);
}
