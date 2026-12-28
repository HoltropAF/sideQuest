import { describe, expect, it } from "vitest";
import { countPending, emptyState, mergeRemote, photoPath, removalEntry, type LocalData, type Row } from "./merge";
import { PhotoRefused, retryDelay, runSync, type Remote, type Snapshot, type Store } from "./engine";
import { MAX_PHOTO_BYTES, preparePhoto, supabaseRemote } from "./remote";
import { reconcileImportedVisits, type StoredVisit } from "../visits";
import { removeIdeaRecords, removeVisit, rowForm, rowPatch } from "../edits";

const UID = "user-1";
const ID = "11111111-1111-4111-8111-111111111111";
const PHOTO = "data:image/jpeg;base64,AAAA";
const row = (extra: Partial<Row> = {}): Row => ({ id: ID, name: "Lantern walk", remark: "idea", personal_note: null, recommendation: "recommend", visited_at: null, photo_paths: [], ...extra });
const visit = (extra: Partial<StoredVisit> = {}): StoredVisit => ({ id: "v1", itemId: ID, date: "2026-12-01", rating: 5, note: "lovely", wouldAgain: "yes", ...extra });
const item = (id: string, extra = {}) => ({ id, kind: "activity" as const, name: "Moon museum", category: "Other", area: "", note: "go", ...extra });

// An in-memory server with the same promises as the Supabase adapter.
function fakeServer(rows: Row[] = []) {
  const server = { rows, saved: new Set<string>(), photos: new Set<string>(), calls: [] as string[], fail: new Set<string>() };
  const step = (name: string) => {
    server.calls.push(name);
    if (server.fail.has(name)) throw new Error(`${name} failed`);
  };
  const remote: Remote = {
    async listActivities() { step("list"); return structuredClone(server.rows); },
    async listSaved() { step("listSaved"); return [...server.saved]; },
    async insertActivity(value) {
      step("insert");
      const existing = server.rows.find((r) => r.id === value.id);
      if (existing) return structuredClone(existing);
      server.rows.push(structuredClone(value) as Row);
      if (server.fail.has("insert-answer")) throw new Error("connection lost");
      return structuredClone(value) as Row;
    },
    async updateActivity(id, patch) {
      step("update");
      const found = server.rows.find((r) => r.id === id)!;
      Object.assign(found, structuredClone(patch));
      return structuredClone(found);
    },
    async setSaved(id, saved) { step("setSaved"); if (saved) server.saved.add(id); else server.saved.delete(id); },
    async uploadPhoto(path) { step("upload"); server.photos.add(path); },
    async photoExists(path) { step("exists"); return server.photos.has(path); },
    async deletePhoto(path) { step("delete"); server.photos.delete(path); },
    async listPhotos(id) { step("listPhotos"); return [...server.photos].filter((path) => path.startsWith(`${UID}/${id}/`)); },
    async deleteActivity(id) { step("deleteRow"); server.rows = server.rows.filter((r) => r.id !== id); },
  };
  return { server, remote };
}

function memoryStore(start: Partial<Snapshot> = {}) {
  let snapshot: Snapshot = { items: [], saved: [], visits: [], rows: [], removals: [], edits: {}, deletions: [], gone: {}, state: null, ...start };
  const control = { full: false };
  const store: Store = {
    read: () => structuredClone(snapshot),
    write(changes) {
      if (control.full) return false;
      snapshot = { ...snapshot, ...structuredClone(changes) };
      return true;
    },
  };
  return { store, control, get: () => snapshot };
}

const data = (extra: Partial<LocalData> = {}): LocalData => ({ items: [], saved: [], visits: [], ...extra });

describe("merge rules", () => {
  it("does not turn a note without a date into a visit", () => {
    const result = mergeRemote(data(), emptyState(UID), [row({ personal_note: "just an idea" })], []);
    expect(result.data.visits).toEqual([]);
    expect(result.pushes).toEqual([]);
  });

  it("brings a dated visit, its photos and a favourite to a new device", () => {
    const result = mergeRemote(data(), emptyState(UID), [row({ visited_at: "2026-11-01", personal_note: "good", photo_paths: ["u/a.jpg"] })], [ID]);
    expect(result.data.visits).toMatchObject([{ date: "2026-11-01", note: "good", photos: ["sb:u/a.jpg"], wouldAgain: "yes" }]);
    expect(result.data.saved).toEqual([ID]);
    expect(result.pushes).toEqual([]);
  });

  it("lets the server win when nothing changed on this device", () => {
    const first = mergeRemote(data(), emptyState(UID), [row({ visited_at: "2026-11-01", personal_note: "old" })], [ID]);
    const second = mergeRemote(first.data, first.state, [row({ visited_at: "2026-11-01", personal_note: "new" })], []);
    expect(second.data.visits).toMatchObject([{ note: "new" }]);
    expect(second.data.saved).toEqual([]);
    expect(second.pushes).toEqual([]);
  });

  it("keeps and flags the local version when both changed", () => {
    const first = mergeRemote(data(), emptyState(UID), [row({ visited_at: "2026-11-01", personal_note: "start" })], []);
    const edited = first.data.visits.map((v) => ({ ...v, note: "mine" }));
    const second = mergeRemote({ ...first.data, visits: edited }, first.state, [row({ visited_at: "2026-11-01", personal_note: "theirs" })], []);
    expect(second.data.visits).toMatchObject([{ note: "mine" }]);
    expect(second.state.conflicts[ID]).toMatchObject({ reason: "visit", server: { note: "theirs" } });
    expect(second.pushes[0].visit?.patch).toEqual({ personal_note: "mine" });
  });

  it("flags a first sync where both already hold a different visit", () => {
    const result = mergeRemote(data({ visits: [visit()] }), emptyState(UID), [row({ visited_at: "2026-11-01", personal_note: "older" })], []);
    expect(result.state.conflicts[ID]).toMatchObject({ server: { date: "2026-11-01", note: "older" } });
    expect(result.pushes[0].visit?.patch).toMatchObject({ visited_at: "2026-12-01", personal_note: "lovely" });
  });

  it("takes over a note that was cleared on another device", () => {
    const first = mergeRemote(data(), emptyState(UID), [row({ visited_at: "2026-11-01", personal_note: "old" })], []);
    const second = mergeRemote(first.data, first.state, [row({ visited_at: "2026-11-01", personal_note: null })], []);
    expect(second.data.visits).toMatchObject([{ note: "" }]);
    expect(second.pushes).toEqual([]);
  });

  it("does not clear a stored note or photos with a new visit that has none", () => {
    const first = mergeRemote(data(), emptyState(UID), [row({ visited_at: "2026-11-01", personal_note: "first time", photo_paths: ["u/a.jpg"] })], []);
    const visits = [...first.data.visits, visit({ note: "" })];
    const second = mergeRemote({ ...first.data, visits }, first.state, [row({ visited_at: "2026-11-01", personal_note: "first time", photo_paths: ["u/a.jpg"] })], []);
    expect(second.pushes[0].visit?.patch).toEqual({ visited_at: "2026-12-01" });
  });

  it("clears a note that was emptied on the visit it came from", () => {
    const first = mergeRemote(data(), emptyState(UID), [row({ visited_at: "2026-11-01", personal_note: "oops" })], []);
    const visits = first.data.visits.map((v) => ({ ...v, note: "" }));
    const second = mergeRemote({ ...first.data, visits }, first.state, [row({ visited_at: "2026-11-01", personal_note: "oops" })], []);
    expect(second.pushes[0].visit?.patch).toEqual({ personal_note: null });
  });

  it("keeps the idea's own description when a first visit note takes its column", () => {
    const result = mergeRemote(data({ visits: [visit()] }), emptyState(UID), [row({ personal_note: "from the old list" })], []);
    expect(result.pushes[0].visit?.patch).toMatchObject({ personal_note: "lovely", remark: "idea\n\nfrom the old list" });
  });

  it("counts what waits and what stays on this device", () => {
    const local = data({ items: [item("own-1"), item("own-2", { draft: true })], saved: ["food-1", ID], visits: [visit({ date: "" })] });
    expect(countPending(local, emptyState(UID), [ID])).toMatchObject({ waiting: 2, localOnly: 2 });
  });
});

describe("undated notes", () => {
  it("lists a stored note without a date and never dates it or writes it back", async () => {
    const { server, remote } = fakeServer([row({ personal_note: "we loved it", photo_paths: ["user-1/a.jpg"] })]);
    server.photos.add("user-1/a.jpg");
    const { store, get } = memoryStore();
    await runSync(store, remote, UID);
    await runSync(store, remote, UID);
    expect(get().visits).toMatchObject([{ id: `imported-${ID}`, date: "", note: "we loved it", photos: ["sb:user-1/a.jpg"] }]);
    expect(server.rows[0].visited_at).toBeNull();
    expect(server.calls).not.toContain("update");
    expect(countPending(get(), get().state!, [ID])).toMatchObject({ waiting: 0, localOnly: 0 });
  });

  it("leaves out copied descriptions, but never an entry the person edited", () => {
    for (const note of ["idea", "Added by you."]) {
      expect(reconcileImportedVisits([], [row({ personal_note: note })])).toEqual([]);
      expect(reconcileImportedVisits([visit({ id: `imported-${ID}`, date: "", rating: 0, wouldAgain: undefined, note })], [row({ personal_note: note })])).toEqual([]);
    }
    const edited = visit({ id: `imported-${ID}`, date: "", note: "idea" });
    expect(reconcileImportedVisits([edited], [row({ personal_note: "idea" })])).toEqual([edited]);
  });

  it("keeps the undated note undated when the person logs a dated visit", async () => {
    const { server, remote } = fakeServer([row({ personal_note: "old memory" })]);
    const { store, get } = memoryStore();
    await runSync(store, remote, UID);
    store.write({ visits: [...get().visits, visit({ note: "" })] });
    await runSync(store, remote, UID);
    await runSync(store, remote, UID);
    expect(server.rows[0]).toMatchObject({ visited_at: "2026-12-01", personal_note: "old memory" });
    expect(get().visits.map((v) => v.date).sort()).toEqual(["", "2026-12-01"]);
  });
});

describe("removed photos", () => {
  const OTHER = "data:image/jpeg;base64,BBBB";
  const path = photoPath(UID, ID, PHOTO);
  async function synced() {
    const fake = fakeServer([row()]);
    const memory = memoryStore({ visits: [visit({ photos: [PHOTO, OTHER] })] });
    await runSync(memory.store, fake.remote, UID);
    const remove = () => memory.store.write({ visits: [visit({ photos: [OTHER] })], removals: [removalEntry(ID, PHOTO)] });
    return { ...fake, ...memory, remove };
  }

  it("deletes the object once no idea refers to it", async () => {
    const { server, remote, store, get, remove } = await synced();
    remove();
    server.calls.length = 0;
    expect(await runSync(store, remote, UID)).toEqual({ error: null });
    expect(server.calls.indexOf("update")).toBeLessThan(server.calls.indexOf("delete"));
    expect(server.rows[0].photo_paths).toEqual([photoPath(UID, ID, OTHER)]);
    expect([...server.photos]).toEqual([photoPath(UID, ID, OTHER)]);
    expect(get().removals).toEqual([]);
    expect(get().visits[0].photos).toEqual([OTHER]);
  });

  it("keeps the object until the server has confirmed the removal", async () => {
    const { server, remote, store, get, remove } = await synced();
    remove();
    server.fail.add("update");
    expect((await runSync(store, remote, UID)).error).toContain("failed");
    expect(server.photos.has(path)).toBe(true);
    expect(get().removals).toHaveLength(1);
    expect(get().visits[0].photos).toEqual([OTHER]);
  });

  it("stays queued when the delete fails and is retried", async () => {
    const { server, remote, store, get, remove } = await synced();
    remove();
    server.fail.add("delete");
    expect((await runSync(store, remote, UID)).error).toContain("Removing a photo");
    expect(countPending(get(), get().state!, [ID]).waiting).toBe(1);
    expect(get().visits[0].photos).toEqual([OTHER]);
    server.fail.clear();
    await runSync(store, remote, UID);
    expect(server.photos.has(path)).toBe(false);
    expect(get().removals).toEqual([]);
    expect(get().visits[0].photos).toEqual([OTHER]);
  });

  it("never deletes outside the user's folder or a photo another visit shows", async () => {
    const { server, remote } = fakeServer([row()]);
    server.photos.add("someone-else/x/a.jpg").add(path);
    const { store, get } = memoryStore({ visits: [visit({ id: "old", date: "2026-01-01", photos: [PHOTO] })], removals: ["someone-else/x/a.jpg", `${UID}/../someone-else/a.jpg`, removalEntry(ID, PHOTO)] });
    await runSync(store, remote, UID);
    expect(server.calls).not.toContain("delete");
    expect(get().removals).toEqual([]);
  });

  it("drops a photo deleted on another device, but not one merely replaced", async () => {
    const first = await synced();
    first.server.rows[0].photo_paths = [photoPath(UID, ID, OTHER)];
    await runSync(first.store, first.remote, UID);
    expect([...first.get().visits[0].photos!].sort()).toEqual([PHOTO, OTHER]);
    expect(first.server.rows[0].photo_paths).toHaveLength(2);

    const second = await synced();
    second.server.rows[0].photo_paths = [photoPath(UID, ID, OTHER)];
    second.server.photos.delete(path);
    second.server.calls.length = 0;
    await runSync(second.store, second.remote, UID);
    expect(second.get().visits[0].photos).toEqual([OTHER]);
    expect(second.server.calls).not.toContain("upload");
  });
});

describe("sync engine", () => {
  it("sends visits, photos and favourites once, however often it runs", async () => {
    const { server, remote } = fakeServer([row()]);
    const { store, get } = memoryStore({ saved: [ID], visits: [visit({ photos: [PHOTO] })] });
    expect(await runSync(store, remote, UID)).toEqual({ error: null });
    const path = photoPath(UID, ID, PHOTO);
    expect(path.startsWith(`${UID}/`)).toBe(true);
    expect(server.rows[0]).toMatchObject({ visited_at: "2026-12-01", personal_note: "lovely", photo_paths: [path] });
    expect([...server.saved]).toEqual([ID]);
    server.calls.length = 0;
    await runSync(store, remote, UID);
    expect(server.calls).toEqual(["list", "listSaved"]);
    expect(get().visits[0].photos).toEqual([PHOTO]);
    expect(countPending(get(), get().state!, [ID]).waiting).toBe(0);
  });

  it("keeps everything and stays pending while writes fail, then retries", async () => {
    const { server, remote } = fakeServer([row()]);
    const { store, get } = memoryStore({ saved: [ID], visits: [visit()] });
    server.fail.add("update").add("setSaved");
    expect((await runSync(store, remote, UID)).error).toContain("failed");
    expect(get().visits).toHaveLength(1);
    expect(get().saved).toEqual([ID]);
    expect(get().state).toMatchObject({ failures: 1 });
    expect(get().state!.lastSyncedAt).toBeUndefined();
    expect(countPending(get(), get().state!, [ID]).waiting).toBe(1);
    server.fail.clear();
    expect((await runSync(store, remote, UID)).error).toBeNull();
    expect(get().state).toMatchObject({ failures: 0 });
    expect(server.rows[0].visited_at).toBe("2026-12-01");
  });

  it("removes a local idea only once the server has confirmed it, without duplicates", async () => {
    const { server, remote } = fakeServer();
    const { store, get } = memoryStore({ items: [item("own-9", { syncPending: true })], saved: ["own-9"] });
    server.fail.add("insert-answer");
    expect((await runSync(store, remote, UID)).error).toContain("connection lost");
    expect(get().items).toHaveLength(1);
    server.fail.clear();
    await runSync(store, remote, UID);
    expect(server.rows).toHaveLength(1);
    expect(get().items).toEqual([]);
    expect(get().saved).toEqual([server.rows[0].id]);
    expect(server.saved.has(server.rows[0].id)).toBe(true);
  });

  it("does not send an old local idea over a different one with the same name", async () => {
    const { server, remote } = fakeServer([row({ name: "Moon museum", remark: "something else" })]);
    const { store, get } = memoryStore({ items: [item("own-9")] });
    await runSync(store, remote, UID);
    expect(server.rows).toHaveLength(1);
    expect(get().items).toHaveLength(1);
    expect(get().state!.conflicts["own-9"].reason).toBe("duplicate-name");
  });

  it("sends nothing when the server cannot be read or storage is full", async () => {
    const { server, remote } = fakeServer([row()]);
    const memory = memoryStore({ visits: [visit()] });
    server.fail.add("list");
    await runSync(memory.store, remote, UID);
    expect(server.calls).not.toContain("update");
    server.fail.clear();
    memory.control.full = true;
    expect((await runSync(memory.store, remote, UID)).error).toContain("storage");
    expect(server.calls).not.toContain("update");
  });

  it("backs off and then stays at ten minutes", () => {
    expect([1, 2, 3, 4, 9].map(retryDelay)).toEqual([5000, 30000, 120000, 600000, 600000]);
  });
});

describe("first sync", () => {
  const local = () => ({ items: [item("own-9")], saved: [ID], visits: [visit({ photos: [PHOTO] })] });

  it("says what it would send without sending anything", async () => {
    const { server, remote } = fakeServer([row()]);
    const { store, get } = memoryStore(local());
    const result = await runSync(store, remote, UID, { send: false });
    expect(result.plan).toEqual({ ideas: 1, visits: 1, favourites: 1, photos: 1, changed: 0 });
    expect(server.calls.filter((call) => !["list", "listSaved"].includes(call))).toEqual([]);
    expect(get()).toMatchObject({ items: [{ id: "own-9" }], saved: [ID] });
    expect(get().state!.lastSyncedAt).toBeUndefined();
  });

  it("keeps those photos too when the review came first", async () => {
    const { server, remote } = fakeServer([row({ visited_at: "2026-01-01", photo_paths: ["user-1/old.jpg"] })]);
    const { store } = memoryStore({ visits: [visit({ photos: [PHOTO] })] });
    await runSync(store, remote, UID, { send: false });
    await runSync(store, remote, UID);
    expect(server.rows[0].photo_paths).toHaveLength(2);
  });

  it("counts visits that would replace one already in Supabase", async () => {
    const { remote } = fakeServer([row({ visited_at: "2026-01-01", personal_note: "older" })]);
    const { store } = memoryStore({ visits: [visit()] });
    expect((await runSync(store, remote, UID, { send: false })).plan).toMatchObject({ visits: 1, changed: 1 });
  });

  it("keeps photos already in Supabase when this device adds its own", async () => {
    const { server, remote } = fakeServer([row({ visited_at: "2026-01-01", photo_paths: ["user-1/old.jpg"] })]);
    const { store } = memoryStore({ visits: [visit({ photos: [PHOTO] })] });
    await runSync(store, remote, UID);
    expect([...server.rows[0].photo_paths!].sort()).toEqual([photoPath(UID, ID, PHOTO), "user-1/old.jpg"].sort());
  });
});

describe("refused and failed photos", () => {
  const BAD = "data:image/gif;base64,CCCC";

  it("keeps a refused photo here and sends everything else", async () => {
    const { server, remote } = fakeServer([row()]);
    const upload = remote.uploadPhoto;
    remote.uploadPhoto = async (path, data) => { if (data === BAD) throw new PhotoRefused("it is over 10 MB"); return upload(path, data); };
    const { store, get } = memoryStore({ saved: [ID], visits: [visit({ photos: [BAD, PHOTO] })] });
    expect((await runSync(store, remote, UID)).error).toContain("over 10 MB");
    expect(server.rows[0]).toMatchObject({ visited_at: "2026-12-01", photo_paths: [photoPath(UID, ID, PHOTO)] });
    expect([...server.saved]).toEqual([ID]);
    expect(get().visits[0].photos).toEqual([BAD, PHOTO]);
    server.calls.length = 0;
    expect(await runSync(store, remote, UID)).toEqual({ error: null });
    expect(server.calls).not.toContain("upload");
    expect(countPending(get(), get().state!, [ID]).waiting).toBe(0);
    expect(get().visits[0].photos).toEqual([BAD, PHOTO]);
  });

  it("sends the date and note when an upload fails, and retries the photo", async () => {
    const { server, remote } = fakeServer([row()]);
    const { store, get } = memoryStore({ visits: [visit({ photos: [PHOTO] })] });
    server.fail.add("upload");
    expect((await runSync(store, remote, UID)).error).toContain("Photo for");
    expect(server.rows[0]).toMatchObject({ visited_at: "2026-12-01", personal_note: "lovely", photo_paths: [] });
    expect(countPending(get(), get().state!, [ID]).waiting).toBe(1);
    server.fail.clear();
    expect(await runSync(store, remote, UID)).toEqual({ error: null });
    expect(server.rows[0].photo_paths).toEqual([photoPath(UID, ID, PHOTO)]);
  });

  it("shrinks what the bucket would refuse, or says why it cannot", async () => {
    const jpeg = new Blob(["x"], { type: "image/jpeg" });
    const gif = new Blob(["x"], { type: "image/gif" });
    expect(await preparePhoto(jpeg)).toBe(jpeg);
    expect(await preparePhoto(gif, async () => jpeg)).toBe(jpeg);
    await expect(preparePhoto(gif, async () => { throw new Error("cannot"); })).rejects.toThrow("not accepted");
    const huge = new Blob([new Uint8Array(MAX_PHOTO_BYTES + 1)], { type: "image/jpeg" });
    await expect(preparePhoto(huge, async () => huge)).rejects.toThrow("over 10 MB");
  });
});

describe("old ids and a full cache", () => {
  it("does not drop a local idea that differs from its namesake, until told to send it", async () => {
    const { server, remote } = fakeServer([row({ name: "Moon museum", remark: "go", categories: ["Other"], locations: [] })]);
    const { store, get } = memoryStore({ items: [item("own-9", { website: "https://example.test" })] });
    await runSync(store, remote, UID);
    expect(get().items).toHaveLength(1);
    expect(server.rows).toHaveLength(1);
    store.write({ items: [item("own-9", { website: "https://example.test", uploadAnyway: true })] });
    await runSync(store, remote, UID);
    expect(server.rows).toHaveLength(2);
    expect(get().items).toEqual([]);
    expect(get().state!.conflicts).toEqual({});
  });

  it("re-links anything saved under an old id during the upload", async () => {
    const { server, remote } = fakeServer();
    const { store, get } = memoryStore({ items: [item("own-9")] });
    await runSync(store, remote, UID);
    store.write({ saved: ["own-9"], visits: [visit({ itemId: "own-9" })] });
    await runSync(store, remote, UID);
    expect(get().saved).toEqual([server.rows[0].id]);
    expect(get().visits[0].itemId).toBe(server.rows[0].id);
    expect(server.rows[0].visited_at).toBe("2026-12-01");
  });

  it("still syncs when the offline cache does not fit", async () => {
    const { server, remote } = fakeServer([row()]);
    const memory = memoryStore({ saved: [ID] });
    const store: Store = { read: memory.store.read, write: (changes) => (changes.rows ? false : memory.store.write(changes)) };
    expect(await runSync(store, remote, UID)).toEqual({ error: null });
    expect([...server.saved]).toEqual([ID]);
  });
});

describe("editing and deleting", () => {
  async function synced(extra: Partial<Row> = {}, visits = [visit({ photos: [PHOTO] })]) {
    const fake = fakeServer([row(extra)]);
    const memory = memoryStore({ saved: [ID], visits });
    await runSync(memory.store, fake.remote, UID);
    fake.server.calls.length = 0;
    return { ...fake, ...memory };
  }
  const drop = (memory: ReturnType<typeof memoryStore>, target: StoredVisit) => {
    const snapshot = memory.get();
    const records = removeVisit({ visits: snapshot.visits, removals: snapshot.removals, edits: snapshot.edits }, target, snapshot.rows[0], false);
    memory.store.write(records);
  };

  it("changes only the columns the person changed", () => {
    const stored = row({ categories: ["Other", "Social"], locations: ['{"label":"Utrecht","city":"Utrecht"}', "Somewhere"], price: 25, price_unit: "person" });
    const form = rowForm(stored);
    expect(form).toMatchObject({ category: "Other", tags: "Social", lines: ["Utrecht", "Somewhere"], price: "25", note: "idea" });
    expect(rowPatch(stored, form, [], false)).toEqual({});
    expect(rowPatch(stored, { ...form, name: "Night walk", price: "€30" }, [], false)).toEqual({ name: "Night walk", price: 30, price_unit: "person" });
    expect(rowPatch(stored, { ...form, category: "Treats" }, [], true)).toEqual({ categories: ["Treats", "Social", "Food & drink"] });
  });

  it("sends an edit once, and keeps it waiting while it fails", async () => {
    const { server, remote, store, get } = await synced();
    store.write({ edits: { [ID]: { name: "Night walk" } } });
    server.fail.add("update");
    expect((await runSync(store, remote, UID)).error).toContain("failed");
    expect(countPending(get(), get().state!, [ID]).waiting).toBe(1);
    server.fail.clear();
    await runSync(store, remote, UID);
    expect(server.rows[0].name).toBe("Night walk");
    expect(get().edits).toEqual({});
  });

  it("deletes an idea with its favourite and photos", async () => {
    const { server, remote, store, get } = await synced();
    const records = removeIdeaRecords({ visits: get().visits, removals: [], edits: {} }, ID);
    store.write({ ...records, saved: [], deletions: [ID] });
    server.fail.add("deleteRow");
    expect((await runSync(store, remote, UID)).error).toContain("Deleting an idea");
    expect(get().deletions).toEqual([ID]);
    expect(get().visits).toEqual([]);
    server.fail.clear();
    expect(await runSync(store, remote, UID)).toEqual({ error: null });
    expect(server.rows).toEqual([]);
    expect(server.saved.size).toBe(0);
    expect(server.photos.size).toBe(0);
    expect(get()).toMatchObject({ deletions: [], removals: [], visits: [], saved: [] });
  });

  it("clears a deleted visit from Supabase, with its photo", async () => {
    const memory = await synced();
    drop(memory, memory.get().visits[0]);
    await runSync(memory.store, memory.remote, UID);
    await runSync(memory.store, memory.remote, UID);
    expect(memory.server.rows[0]).toMatchObject({ visited_at: null, personal_note: null, photo_paths: [] });
    expect(memory.server.photos.size).toBe(0);
    expect(memory.get().visits).toEqual([]);
  });

  it("sends the earlier visit in place of a deleted one", async () => {
    const older = visit({ id: "old", date: "2026-10-01", note: "first time", photos: [] });
    const memory = await synced({}, [older, visit()]);
    drop(memory, memory.get().visits.find((v) => v.id === "v1")!);
    await runSync(memory.store, memory.remote, UID);
    expect(memory.server.rows[0]).toMatchObject({ visited_at: "2026-10-01", personal_note: "first time" });
    expect(memory.get().visits.map((v) => v.id)).toEqual(["old"]);
  });

  it("does not bring a deleted undated note back", async () => {
    const memory = await synced({ personal_note: "long ago" }, []);
    drop(memory, memory.get().visits[0]);
    await runSync(memory.store, memory.remote, UID);
    await runSync(memory.store, memory.remote, UID);
    expect(memory.get().visits).toEqual([]);
    expect(memory.server.rows[0].personal_note).toBeNull();
  });

  it("follows a deletion made on another device without resurrecting it", async () => {
    const copy = fakeServer([row({ visited_at: "2026-11-01", personal_note: "good" })]);
    const second = memoryStore();
    await runSync(second.store, copy.remote, UID);
    expect(second.get().visits).toHaveLength(1);
    Object.assign(copy.server.rows[0], { visited_at: null, personal_note: null });
    await runSync(second.store, copy.remote, UID);
    await runSync(second.store, copy.remote, UID);
    expect(second.get().visits).toEqual([]);
    expect(copy.server.rows[0].visited_at).toBeNull();
  });

  it("keeps what only this device holds when the visit was deleted elsewhere", async () => {
    const { server, remote, store, get } = await synced({}, [visit({ privateNote: "secret" })]);
    Object.assign(server.rows[0], { visited_at: null, personal_note: null });
    server.calls.length = 0;
    await runSync(store, remote, UID);
    await runSync(store, remote, UID);
    expect(get().visits).toMatchObject([{ privateNote: "secret", localOnly: true }]);
    expect(server.calls).not.toContain("update");
  });

  it("keeps the name of an idea deleted elsewhere while visits refer to it", async () => {
    const { server, remote, store, get } = await synced({}, [visit({ privateNote: "secret" })]);
    server.rows.length = 0;
    await runSync(store, remote, UID);
    expect(get().gone[ID]).toMatchObject({ name: "Lantern walk" });
    expect(get().visits).toHaveLength(1);
  });

  it("sends nothing before the first-sync question is answered", async () => {
    const { server, remote } = fakeServer([row()]);
    const { store } = memoryStore({ edits: { [ID]: { name: "x" } }, deletions: ["y"] });
    await runSync(store, remote, UID, { send: false });
    expect(server.calls).toEqual(["list", "listSaved"]);
  });
});

describe("careful deletions", () => {
  it("brings copies back if an idea disappears and returns", async () => {
    const { server, remote } = fakeServer([row({ visited_at: "2026-11-01", personal_note: "good" })]);
    const { store, get } = memoryStore();
    await runSync(store, remote, UID);
    const kept = server.rows.splice(0);
    await runSync(store, remote, UID);
    expect(get().visits).toEqual([]);
    server.rows.push(...kept);
    await runSync(store, remote, UID);
    expect(get().visits).toMatchObject([{ date: "2026-11-01", note: "good" }]);
  });

  it("does not read an empty list from a lapsed session as deletions", async () => {
    const query = { select: () => query, order: () => query, range: async () => ({ data: [], error: null }) };
    const client = { from: () => query, storage: { from: () => ({}) }, auth: { getSession: async () => ({ data: { session: null } }) } };
    await expect(supabaseRemote(client as never, UID).listActivities()).rejects.toThrow("expired");
  });

  it("leaves a second visit on the same day alone while a deletion is waiting", async () => {
    const { server, remote } = fakeServer([row()]);
    const { store, get } = memoryStore({ visits: [visit({ id: "a", privateNote: "keep" }), visit({ id: "b" })] });
    await runSync(store, remote, UID);
    const snapshot = get();
    store.write(removeVisit({ visits: snapshot.visits, removals: [], edits: {} }, snapshot.visits[1], snapshot.rows[0], false));
    server.fail.add("update");
    await runSync(store, remote, UID);
    expect(get().visits).toMatchObject([{ id: "a" }]);
    expect(get().visits[0].localOnly).toBeUndefined();
    server.fail.clear();
    await runSync(store, remote, UID);
    await runSync(store, remote, UID);
    expect(server.rows[0].visited_at).toBe("2026-12-01");
  });
});
