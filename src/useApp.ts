import { saveVisits, withPhotos } from "./photoStore";
import { fetchCloudPhotos, restoreCloudPhotos } from "./backup";
import { useUndoableDelete } from "./useUndoableDelete";
import { useIdeaImport } from "./useIdeaImport";
import type { Changes } from "./pendingDelete";
import { listenForBack, pushScreen } from "./components/layers";
import { type ActivityAddMode, type InstallPromptEvent, type Item, type ItemLocation, type Kind, type ListTab, type LoggedView, type SortMode, type Tab, type Visit, type WeatherInfo } from "./types";
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from "react";
import { AMSTERDAM, nearCity, nextSpot, readWeather, type Spot, weatherUrl } from "./weather";
import { type IdeaForm, type RowPatch, locationLabel, rowPatch } from "./edits";
import { type Row, type SyncState, removalEntry } from "./sync/merge";
import { type Session } from "@supabase/supabase-js";
import { builtInIds } from "./data/demo";
import { shippedIdeas, useStarter } from "./starter";
import { matches, nothingPicked, type Picked } from "./filters";
import { sharedDraft, type Shared } from "./shared";
import { showMoment } from "./fun/moments";
import { setSky, skyFor } from "./sky";
import { hiddenIds, hiddenVisitIds } from "./pendingDelete";
import { withPhoto } from "./photoLink";
import { isVisit, localDate, shortDate, visitPhotos } from "./visits";
import { celebrateLog } from "./fun/celebrate";
import { exportFun, restoreFun } from "./fun/backupFun";
import { confirmPopup } from "./components/confirm";
import { exportExtras, reducePicture, restoreExtras } from "./extras";
import { centralStations, locateAddress, rowToItem, withPlace } from "./data/places";
import { newId } from "./sync/engine";
import { read, write } from "./storage";
import { ownSite, supabase } from "./supabase";
import { usePhotoUrls, useSync } from "./sync/useSync";

export function useApp() {
  const starter = useStarter();
  const [tab, setTab] = useState<Tab>(() => { const stored = read<Tab>("sq-current-tab", "home"); return stored === "map" ? "home" : stored; /* the map is Home now */ }),
    [query, setQuery] = useState(""),
    [picked, setPicked] = useState<Picked>(nothingPicked);
  const [categoryOrder, setCategoryOrder] = useState<Record<Kind, string[]>>(() => read("sq-category-order", { activity: [], food: [] }));
  const [arrangingFilters, setArrangingFilters] = useState<Kind | null>(null);
  const [custom, setCustom] = useState<Item[]>(() => read("sq-items", [])),
    [saved, setSaved] = useState<string[]>(() => read("sq-saved", [])),
    [visits, setVisits] = useState<Visit[]>(() => read("sq-visits", []));
  const [storageError, setStorageError] = useState("");
  const persist = (entries: Record<string, unknown>, message = "Couldn’t save: this browser’s storage is full or blocked. Nothing was changed. Download a backup in Settings, free some space and try again.") => {
    const ok = write(entries);
    setStorageError(ok ? "" : message);
    return ok;
  };
  const [selected, setSelected] = useState<Item | null>(null),
    [adding, setAdding] = useState<Kind | null>(null),
    [logging, setLogging] = useState<Item | null>(null),
    [toast, setToast] = useState("");
  const [logPhotos, setLogPhotos] = useState<string[]>([]);
  const [activityAddMode, setActivityAddMode] = useState<ActivityAddMode>(() => read("sq-activity-add-mode", "guided"));
  const [foodAddMode, setFoodAddMode] = useState<ActivityAddMode>(() => read("sq-food-add-mode", "guided"));
  const [addStep, setAddStep] = useState(0);
  const [editingDraft, setEditingDraft] = useState<Item | null>(null);
  const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
  const [loggedView, setLoggedView] = useState<LoggedView>(() => read("sq-logged-view", "list"));
  const [compactLogs, setCompactLogs] = useState(false);
  const [loggedQuery, setLoggedQuery] = useState("");
  const [loggedFilter, setLoggedFilter] = useState<Kind | "all">("all");
  const [aiImport, setAiImport] = useState(false);
  const [examples, setExamples] = useState(false);
  const [loggedPicked, setLoggedPicked] = useState<Picked>(nothingPicked);
  const [loggedDeckIndex, setLoggedDeckIndex] = useState(0);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [listTab, setListTab] = useState<ListTab>("all");
  const [sortMode, setSortMode] = useState<SortMode>("recommended");
  const [collectionLimits, setCollectionLimits] = useState<Record<Kind, number>>({ activity: 20, food: 20 });
  const [logPhotoIndexes, setLogPhotoIndexes] = useState<Record<string, number>>({});
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherSpot, setWeatherSpot] = useState<Spot>(AMSTERDAM);
  // Where the device is, when it may tell. An empty map opens there.
  const [here, setHere] = useState<Spot | null>(null);
  const [session, setSession] = useState<Session | null>(null),
    [rows, setRows] = useState<Row[]>(() => read("sq-remote-rows", [])),
    [syncState, setSyncState] = useState<SyncState | null>(() => read("sq-sync", null)),
    [removals, setRemovals] = useState<string[]>(() => read("sq-photo-removals", [])),
    [edits, setEdits] = useState<Record<string, RowPatch>>(() => read("sq-idea-edits", {})),
    [deletions, setDeletions] = useState<string[]>(() => read("sq-deleted-ideas", [])),
    [gone, setGone] = useState<Record<string, Row>>(() => read("sq-gone-ideas", {})),
    [editingIdea, setEditingIdea] = useState<Item | null>(null),
    [authOpen, setAuthOpen] = useState(false),
    [email, setEmail] = useState(""),
    [authBusy, setAuthBusy] = useState(false),
    [authError, setAuthError] = useState("");
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(
    null,
  );
  useEffect(() => {
    window.history.replaceState({ ...(window.history.state || {}), sqTab: tab, sqLayer: false }, "");
    return listenForBack((event) => {
      const previousTab = event.state?.sqTab as Tab | undefined;
      if (previousTab) {
        setTab(previousTab);
        freshTab();
        write({ "sq-current-tab": previousTab });
      }
    });
  }, []);
  // Returning the current value when nothing differs stops needless re-syncs.
  const keep = <T,>(next: T) => (current: T) => (JSON.stringify(current) === JSON.stringify(next) ? current : next);
  const take = (changes: Changes) => {
    if (changes.items) setCustom(keep(changes.items as Item[]));
    if (changes.saved) setSaved(keep(changes.saved));
    if (changes.visits) setVisits(keep(changes.visits));
    if (changes.removals) setRemovals(keep(changes.removals));
    if (changes.edits) setEdits(keep(changes.edits));
    if (changes.deletions) setDeletions(keep(changes.deletions));
  };
  const deleting = useUndoableDelete(take, () => setStorageError("Couldn’t delete: this browser’s storage is full or blocked. Nothing was removed."));
  const importing = useIdeaImport((changes) => {
    setCustom(changes.items);
    if (changes.saved) setSaved(changes.saved);
  }, (message) => flash(message));
  // What an imported file is compared with.
  const importExisting = () => ({ items: all, ids: [...builtInIds, ...rows.map((row) => row.id), ...deletions] });
  const hiddenIdeas = hiddenIds(deleting.pending);
  const hiddenVisits = hiddenVisitIds(deleting.pending);
  const drafts = custom.filter((item) => item.draft && !hiddenIdeas.includes(item.id));
  // Waiting edits and deletions show at once.
  const shownRows = rows.filter((row) => !deletions.includes(row.id)).map((row): Row => ({ ...row, ...edits[row.id] }));
  const remote = session ? shownRows.map(rowToItem) : [];
  const uid = session?.user.id ?? null;
  const sync = useSync({
    uid,
    data: { items: custom, saved, visits, removals, edits, deletions },
    rows,
    state: syncState,
    onChange: (changes) => {
      take(changes);
      if (changes.rows) setRows(keep(changes.rows));
      if (changes.gone) setGone(keep(changes.gone));
      if (changes.state !== undefined) setSyncState(keep(changes.state));
    },
  });
  const loggedVisits = visits.filter((visit) => isVisit(visit) && !hiddenVisits.includes(visit.id) && !hiddenIdeas.includes(visit.itemId));
  const findItem = (id: string): Item | undefined => {
    const item = all.find((candidate) => candidate.id === id);
    return item || (gone[id] ? { ...rowToItem(gone[id]), name: `${gone[id].name} (deleted)` } : undefined);
  };
  const photoUrl = usePhotoUrls(uid, loggedVisits, logPhotos);
  const all = [...shippedIdeas(starter), ...remote, ...custom.filter((item) => !item.draft)].map(withPlace).filter((item) => !hiddenIdeas.includes(item.id)),
    activityItems = all.filter((x) => x.kind === "activity"),
    foodItems = all.filter((x) => x.kind === "food");
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) =>
      setSession(next),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    const capture = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", capture);
    return () => window.removeEventListener("beforeinstallprompt", capture);
  }, []);
  // The weather is for one spot. A new spot is taken only when it is far enough away.
  const lookAt = useCallback((latitude: number, longitude: number) => setWeatherSpot((current) => nextSpot(current, { latitude, longitude })), []);
  useEffect(() => {
    // Where you are, when the device may tell: on opening the app and on coming back to it.
    const locate = () => {
      if (document.visibilityState !== "visible" || !navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition((position) => { lookAt(position.coords.latitude, position.coords.longitude); setHere({ latitude: position.coords.latitude, longitude: position.coords.longitude }); }, () => undefined, { maximumAge: 600000, timeout: 8000 });
    };
    locate();
    document.addEventListener("visibilitychange", locate);
    return () => document.removeEventListener("visibilitychange", locate);
  }, [lookAt]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(weatherUrl(weatherSpot), { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Weather unavailable")))
      .then((data) => setWeather(readWeather(data)))
      .catch((error: Error) => { if (error.name !== "AbortError") setWeather(null); });
    return () => controller.abort();
  }, [weatherSpot]);
  useEffect(() => {
    const update = () => setSky(skyFor(weather, new Date()));
    update();
    const timer = window.setInterval(update, 600000);
    return () => window.clearInterval(timer);
  }, [weather]);
  const weatherPlace = nearCity(weatherSpot, Object.values(centralStations));
  const flash = (s: string) => {
    setToast(s);
    if (/saved|added|logged|favourite/i.test(s)) navigator.vibrate?.(12);
    setTimeout(() => setToast(""), 1600);
  };
  // Every tab starts without a search or filters, whether you tap it or go back to it.
  function freshTab() {
    setQuery("");
    setPicked(nothingPicked);
    setFavoritesOnly(false);
    setListTab("all");
    setSortMode("recommended");
    // Memories too: every tab starts afresh.
    setLoggedQuery("");
    setLoggedFilter("all");
    setLoggedPicked(nothingPicked);
    setLoggedDeckIndex(0);
  }
  const go = (t: Tab) => {
    if (t !== tab) pushScreen({ sqTab: t });
    setTab(t);
    write({ "sq-current-tab": t });
    freshTab();
    if (t !== tab) window.scrollTo(0, 0);
    if (t === "activity" || t === "food") setCollectionLimits((current) => ({ ...current, [t]: 20 }));
  };
  const saveCategoryOrder = (kind: Kind, next: string[]) => {
    const value = { ...categoryOrder, [kind]: next };
    if (persist({ "sq-category-order": value })) setCategoryOrder(value);
  };
  const togglePriorityCategory = (kind: Kind, value: string) => {
    const current = categoryOrder[kind];
    if (current.includes(value)) {
      saveCategoryOrder(kind, current.filter((item) => item !== value));
    } else if (current.length < 4) {
      saveCategoryOrder(kind, [...current, value]);
    } else {
      flash("Choose up to four first filters");
    }
  };
  const movePriorityCategory = (kind: Kind, value: string, direction: -1 | 1) => {
    const next = [...categoryOrder[kind]], from = next.indexOf(value), to = from + direction;
    if (from < 0 || to < 0 || to >= next.length) return;
    [next[from], next[to]] = [next[to], next[from]];
    saveCategoryOrder(kind, next);
  };
  const setFavourites = (ids: string[], on: boolean) => {
    const next = on ? [...new Set([...saved, ...ids])] : saved.filter((id) => !ids.includes(id));
    if (!persist({ "sq-saved": next })) return false;
    setSaved(next);
    return true;
  };
  const toggle = (id: string) => { setFavourites([id], !saved.includes(id)); };
  // The form for an idea: empty, to finish a draft, or to change an idea.
  const openIdeaForm = (kind: Kind, from: { draft?: Item; idea?: Item } = {}) => {
    setEditingDraft(from.draft ?? null);
    setEditingIdea(from.idea ?? null);
    setAddStep(0);
    setAdding(kind);
  };
  const closeIdeaForm = () => {
    setAdding(null);
    setEditingDraft(null);
    setEditingIdea(null);
    setAddStep(0);
  };
  // The form for a visit: a new one, or one to change.
  const openLogForm = (item: Item, visit: Visit | null = null) => {
    setEditingVisit(visit);
    setLogPhotos(visit ? visitPhotos(visit) : []);
    setLogging(item);
  };
  const closeLogForm = () => {
    setLogging(null);
    setEditingVisit(null);
    setLogPhotos([]);
  };
  // From another app: kept as a draft at once, then opened to finish.
  const addShared = (shared: Shared, kind: Kind) => {
    const draft = sharedDraft(shared, kind, newId());
    if (!persist({ "sq-items": [...custom, draft] })) return false;
    setCustom([...custom, draft]);
    openIdeaForm(kind, { draft });
    return true;
  };
  const deleteDraft = (draft: Item) => deleting.request({ kind: "draft", id: draft.id, label: draft.name });
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      kind = adding!;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const isDraft = submitter?.value === "draft";
    const requestedLocations = String(f.get("locations") || "").split("\n").map((value) => value.trim()).filter(Boolean);
    const locations: ItemLocation[] = [];
    const locationEntries = [...requestedLocations];
    const row = editingIdea ? shownRows.find((candidate) => candidate.id === editingIdea.id) : undefined;
    // Lines left as they were keep the place already stored for them.
    const stored = new Map((Array.isArray(row?.locations) ? row.locations as string[] : []).map((entry) => [locationLabel(entry), entry]));
    let looked = 0;
    for (const [index, value] of (isDraft ? [] : requestedLocations).entries()) {
      const kept = stored.get(value);
      if (kept !== undefined) {
        locationEntries[index] = kept;
        continue;
      }
      if (looked++) await new Promise((resolve) => window.setTimeout(resolve, 1100));
      try {
        const location = await locateAddress(value);
        if (location) {
          locations.push(location);
          locationEntries[index] = JSON.stringify(location);
        }
      } catch {
        // The SideQuest can still be saved if an external lookup is unavailable.
      }
    }
    const x: Item = {
      id: editingDraft?.id || editingIdea?.id || newId(),
      kind,
      name: String(f.get("name") || "Untitled idea"),
      category: String(f.get("category") || "Other"),
      area: String(f.get("area") || requestedLocations[0] || (isDraft ? "Location needed" : "")),
      address: locations.length === 1 ? locations[0].address : "",
      locations,
      locationLines: requestedLocations,
      locationEntries,
      locationAccuracy: locations.length ? "verified" : undefined,
      website: String(f.get("website") || ""),
      price: String(f.get("price") || ""),
      photo: String(f.get("photo") || ""),
      tags: String(f.get("tags") || ""),
      note: String(f.get("note") || "Added by you."),
      icon: kind === "food" ? "🍽️" : "✨",
      recommended: true,
      draft: isDraft,
      syncPending: !isDraft,
      uploadAnyway: editingIdea?.uploadAnyway,
    };
    if (row) {
      const form: IdeaForm = { name: x.name, category: x.category, tags: x.tags || "", lines: requestedLocations, website: x.website || "", price: x.price || "", photo: x.photo || "", note: String(f.get("note") || "") };
      const patch = rowPatch(row, form, locationEntries, kind === "food");
      if (Object.keys(patch).length) {
        const next = { ...edits, [row.id]: { ...edits[row.id], ...patch } };
        if (!persist({ "sq-idea-edits": next }, "Couldn’t save this change: this browser’s storage is full or blocked. Your entry is still open. Free some space and try again.")) return;
        setEdits(next);
        flash("Changes saved");
      }
      closeIdeaForm();
      return;
    }
    const n = editingDraft || editingIdea ? custom.map((item) => item.id === x.id ? x : item) : [...custom, x];
    // If it cannot be stored, leave the form open so nothing is lost.
    if (!persist({ "sq-items": n }, "Couldn’t save this idea: this browser’s storage is full or blocked. Your entry is still open. Free some space and try again.")) return;
    setCustom(n);
    closeIdeaForm();
    if (!isDraft && !editingIdea) go(kind);
    const missing = requestedLocations.length - locations.length;
    flash(editingIdea ? "Changes saved" : isDraft ? "Idea saved as a draft" : missing ? `${x.name} added · ${missing} location${missing === 1 ? "" : "s"} could not be matched` : `${x.name} added`);
  };
  const log = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const dateChoice = String(f.get("dateChoice") || "today");
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const date = dateChoice === "today" ? localDate(today)
      : dateChoice === "yesterday" ? localDate(yesterday)
        : dateChoice === "undetermined" ? "" : String(f.get("customDate") || "");
    const actualSpend = String(f.get("actualSpend") || f.get("spendPreset") || "");
    const x: Visit = {
        id: editingVisit?.id || `visit-${Date.now()}`,
        itemId: logging!.id,
        date,
        rating: Number(f.get("rating")),
        note: String(f.get("note") || ""),
        companions: String(f.get("companions") || ""),
        photo: String(f.get("photo") || ""),
        photos: logPhotos,
        wouldAgain: String(f.get("wouldAgain") || ""),
        actualSpend,
        highlight: String(f.get("highlight") || ""),
        privateNote: String(f.get("privateNote") || ""),
        visitStatus: "visited",
      };
    const n = editingVisit ? visits.map((visit) => visit.id === editingVisit.id ? x : visit) : [...visits, x];
    const before = editingVisit ? visitPhotos(editingVisit) : [];
    const removed = builtInIds.has(x.itemId) ? []
      : before.filter((photo) => !logPhotos.includes(photo) && /^(sb|data|idb):/.test(photo)).map((photo) => removalEntry(x.itemId, photo));
    const nextRemovals = [...new Set([...removals, ...removed])];
    // If it cannot be stored, leave the form open so nothing is lost.
    // A photo that no longer fits goes to the photo store instead.
    const stored = await saveVisits(n, { "sq-photo-removals": nextRemovals });
    if (!stored) {
      setStorageError("Couldn’t save this visit: this browser’s storage is full or blocked. Your entry is still open. Remove a photo and try again.");
      return;
    }
    setStorageError("");
    setVisits(stored);
    setRemovals(nextRemovals);
    celebrateLog(visits.filter(isVisit), stored.filter(isVisit), x.itemId, !editingVisit);
    if (!editingVisit) showMoment({ kind: "stamp", itemId: x.itemId, date });
    closeLogForm();
    setSelected(null);
    flash(editingVisit ? "Changes saved" : "Visit logged");
  };
  const editIdea = (item: Item) => {
    setSelected(null);
    openIdeaForm(item.kind, { idea: custom.find((candidate) => candidate.id === item.id) || item });
  };
  const deleteIdea = async (item: Item) => {
    const logged = visits.filter((visit) => visit.itemId === item.id).length;
    const inSupabase = rows.some((row) => row.id === item.id);
    const what = logged ? `Its ${logged === 1 ? "logged visit" : `${logged} logged visits`}, with notes and photos, ${logged === 1 ? "is" : "are"} deleted too.` : "It is removed from your lists.";
    const after = inSupabase ? "It is also deleted from Supabase. After a few seconds that cannot be undone." : "You can undo this for a few seconds.";
    if (!(await confirmPopup({ title: `Delete “${item.name}”?`, text: [what, after], yes: "Delete", danger: true }))) return;
    setSelected(null);
    // Also for a local idea when signed in: an upload may be under way.
    deleting.request({ kind: "idea", id: item.id, label: item.name, remote: Boolean(inSupabase || session) });
  };
  // Several ideas at once, from the selection in a list. Built-in ideas are not passed in.
  const deleteIdeas = async (items: Item[]) => {
    if (items.length === 1) return deleteIdea(items[0]).then(() => true);
    const ids = items.map((item) => item.id), logged = visits.filter((visit) => ids.includes(visit.itemId)).length;
    const what = logged ? `Their ${logged === 1 ? "logged visit" : `${logged} logged visits`}, with notes and photos, ${logged === 1 ? "is" : "are"} deleted too.` : "They are removed from your lists.";
    const onServer = (id: string) => rows.some((row) => row.id === id);
    const after = ids.some(onServer) ? "They are also deleted from your account. After a few seconds that cannot be undone." : "You can undo this for a few seconds.";
    if (!(await confirmPopup({ title: `Delete ${items.length} ideas?`, text: [what, after], yes: "Delete", danger: true }))) return false;
    deleting.request({ kind: "ideas", ideas: ids.map((id) => ({ id, remote: Boolean(onServer(id) || session) })), label: `${items.length} ideas` });
    return true;
  };
  // The photo link of one of your own ideas; "" takes it away. It syncs like any edit.
  const setPhotoLink = (item: Item, photo: string) => {
    const row = shownRows.find((candidate) => candidate.id === item.id);
    if (row) {
      const next = { ...edits, [row.id]: { ...edits[row.id], notion_photo_urls: withPhoto(row.notion_photo_urls, photo) } };
      if (!persist({ "sq-idea-edits": next })) return;
      setEdits(next);
    } else {
      const next = custom.map((candidate) => candidate.id === item.id ? { ...candidate, photo } : candidate);
      if (!persist({ "sq-items": next })) return;
      setCustom(next);
    }
    setSelected({ ...item, photo });
  };
  const deleteVisit = (visit: Visit) => {
    closeLogForm();
    deleting.request({ kind: "visit", id: visit.id, label: findItem(visit.itemId)?.name || "this idea", builtIn: builtInIds.has(visit.itemId) });
  };
  const deleteVisits = async (chosen: Visit[]) => {
    const label = `${chosen.length} ${chosen.length === 1 ? "memory" : "memories"}`;
    if (!(await confirmPopup({ title: `Delete ${label}?`, text: ["Their notes and photos are deleted too. The ideas stay in your lists.", "You can undo this for a few seconds."], yes: "Delete", danger: true }))) return false;
    deleting.request({ kind: "visits", visits: chosen.map((visit) => ({ id: visit.id, builtIn: builtInIds.has(visit.itemId) })), label });
    return true;
  };
  const editLog = (visit: Visit) => {
    const item = findItem(visit.itemId);
    if (item) openLogForm(item, visit);
  };
  const addLogPhotos = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files || [])].slice(0, 3 - logPhotos.length);
    const resized = await Promise.all(files.map((file) => reducePicture(file, 1200, 0.72))).catch(() => null);
    if (resized) setLogPhotos((current) => [...current, ...resized].slice(0, 3));
    else flash("That photo could not be opened. Try a JPEG or PNG.");
    event.target.value = "";
  };
  const submitAuth = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password") as string;
    const byLink = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "link";
    if (!byLink && !password) return setAuthError("Fill in your password, or ask for a link.");
    setAuthBusy(true);
    setAuthError("");
    if (session || !byLink) {
      const { error } = session ? await supabase.auth.updateUser({ password }) : await supabase.auth.signInWithPassword({ email, password });
      setAuthBusy(false);
      if (error) return setAuthError(/invalid login/i.test(error.message) ? "That email and password don’t belong together. No password yet? Ask for a link." : error.message);
      setAuthOpen(false);
      flash(session ? "Your password is saved" : "You are signed in");
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        // Your own copy makes your account; the author's site takes no new ones.
        shouldCreateUser: ownSite,
        emailRedirectTo: window.location.origin,
      },
    });
    setAuthBusy(false);
    if (error) {
      setAuthError(!ownSite && /signups? not allowed|not found/i.test(error.message) ? "There is no account with this address here. To sync, make your own copy of SideQuest: it is free, and then everything is yours." : error.message);
      return;
    }
    setAuthOpen(false);
    flash("Check your email and open the SideQuest sign-in link");
  };
  const installApp = async () => {
    if (!installPrompt) {
      flash("Use your browser menu and choose Install app");
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setInstallPrompt(null);
  };
  const dismissConflict = (id: string) => {
    if (!syncState) return;
    const conflicts = { ...syncState.conflicts };
    delete conflicts[id];
    const next = { ...syncState, conflicts };
    if (persist({ "sq-sync": next })) setSyncState(next);
  };
  const uploadAnyway = (id: string) => {
    const next = custom.map((item) => (item.id === id ? { ...item, uploadAnyway: true } : item));
    if (persist({ "sq-items": next })) setCustom(next);
  };
  const exportData = async () => {
    flash("Preparing your backup…");
    const { cloudPhotos, missing } = await fetchCloudPhotos(visits, Boolean(session));
    const backup = { cloudPhotos, app: "SideQuest", version: 1, exportedAt: new Date().toISOString(), customItems: custom, savedIds: saved, visits: await withPhotos(visits), syncedSnapshot: remote, serverRows: rows, fun: exportFun(), extras: await exportExtras() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `sidequest-backup-${localDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    flash(missing ? `Backup downloaded without ${missing} photo${missing === 1 ? "" : "s"} that could not be fetched` : "Backup downloaded");
  };
  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (sync.syncing) {
      flash("Sync is running. Try again in a moment.");
      event.target.value = "";
      return;
    }
    try {
      const backup = JSON.parse(await file.text());
      if (backup.app !== "SideQuest" || !Array.isArray(backup.customItems)) throw new Error("Invalid backup");
      const nextSaved = Array.isArray(backup.savedIds) ? backup.savedIds : [];
      const nextVisits = Array.isArray(backup.visits) ? backup.visits : [];
      const count = (items: number, favourites: number, logs: Visit[]) => `${items} added ideas and drafts, ${favourites} favourites and ${logs.filter(isVisit).length} logged visits`;
      const replace = await confirmPopup({ title: "Restore this backup?", text: [`On this device now: ${count(custom.length, saved.length, visits)}.`, `In the backup: ${count(backup.customItems.length, nextSaved.length, nextVisits)}.`, "What is on this device now will be replaced.", ...(session ? ["You are signed in: you are asked again before anything is sent to Supabase."] : [])], yes: "Restore", danger: true });
      // Cloud photos that are gone from Supabase come back from the backup.
      const restored = replace && await saveVisits(await restoreCloudPhotos(nextVisits, backup.cloudPhotos || {}, Boolean(session)), { "sq-items": backup.customItems, "sq-saved": nextSaved, "sq-sync": null, "sq-visit-sync": null, "sq-visits-gone": [], "sq-sync-approved": null, "sq-idea-edits": {}, "sq-deleted-ideas": [], "sq-gone-ideas": {} });
      if (replace && !restored) setStorageError("Couldn’t restore: the backup does not fit in this browser’s storage. Nothing was changed.");
      if (restored) {
        setCustom(backup.customItems); setSaved(nextSaved); setVisits(restored); setSyncState(null); setEdits({}); setDeletions([]); setGone({}); deleting.forget(); importing.forget(); sync.reset();
        restoreFun(backup.fun);
        await restoreExtras(backup.extras);
        flash("Backup restored");
      }
    } catch { flash("That backup could not be restored"); }
    event.target.value = "";
  };
  const saveLoggedView = (view: LoggedView) => {
    setLoggedView(view);
    setLoggedDeckIndex(0);
    write({ "sq-logged-view": view });
  };
  const normalizedLoggedQuery = loggedQuery.trim().toLowerCase();
  const filteredLoggedVisits = loggedVisits.filter((visit) => {
    const item = findItem(visit.itemId);
    const matchesFilter = loggedFilter === "all" || loggedFilter === item?.kind;
    const searchable = [item?.name, item?.category, item?.area, item?.note, item?.tags, visit.note, visit.date, shortDate(visit.date), visit.companions, visit.highlight, visit.privateNote].filter(Boolean).join(" ").toLowerCase();
    return matchesFilter && (item ? matches(item, loggedPicked) : loggedPicked === nothingPicked) && (!favoritesOnly || saved.includes(visit.itemId)) && (!normalizedLoggedQuery || searchable.includes(normalizedLoggedQuery));
  });
  const orderedLoggedVisits = [...filteredLoggedVisits].sort((a, b) => {
    // Undated entries come after dated ones, whatever the order.
    if (!a.date !== !b.date) return a.date ? -1 : 1;
    if (sortMode === "az" || sortMode === "za") {
      const aName = findItem(a.itemId)?.name || "";
      const bName = findItem(b.itemId)?.name || "";
      return sortMode === "az" ? aName.localeCompare(bName) : bName.localeCompare(aName);
    }
    return b.date.localeCompare(a.date);
  });
  return { here, deleteIdeas, deleteVisit, deleteVisits, setFavourites, setPhotoLink, addShared, aiImport, setAiImport, examples, setExamples, importing, importExisting, deleting, tab, query, setQuery, picked, setPicked, categoryOrder, arrangingFilters, setArrangingFilters, custom, saved, visits, storageError, setStorageError, selected, setSelected, adding, logging, toast, logPhotos, activityAddMode, setActivityAddMode, foodAddMode, setFoodAddMode, addStep, setAddStep, editingDraft, editingVisit, loggedView, compactLogs, setCompactLogs, loggedQuery, setLoggedQuery, loggedFilter, setLoggedFilter, loggedPicked, setLoggedPicked, loggedDeckIndex, setLoggedDeckIndex, favoritesOnly, setFavoritesOnly, listTab, setListTab, sortMode, setSortMode, collectionLimits, setCollectionLimits, logPhotoIndexes, setLogPhotoIndexes, weather, weatherPlace, lookAt, session, rows, editingIdea, authOpen, setAuthOpen, email, setEmail, authBusy, authError, drafts, shownRows, remote, sync, loggedVisits, findItem, photoUrl, all, activityItems, foodItems, go, togglePriorityCategory, movePriorityCategory, toggle, deleteDraft, add, log, editIdea, deleteIdea, editLog, addLogPhotos, submitAuth, installApp, dismissConflict, uploadAnyway, exportData, importData, saveLoggedView, filteredLoggedVisits, orderedLoggedVisits, openIdeaForm, closeIdeaForm, openLogForm, closeLogForm, setLogPhotos };
}

export type AppModel = ReturnType<typeof useApp>;
