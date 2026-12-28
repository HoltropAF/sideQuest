import { describe, expect, it } from "vitest";
import { PhotoRefused } from "./engine";
import { combine, dataOf, readVisit, syncVisits, visitsWaiting, type VisitData, type VisitRow, type VisitState } from "./visitSync";
import type { StoredVisit } from "../visits";
import type { SyncState } from "./merge";

const UID = "user-1", OTHER = "data:image/jpeg;base64,AAAA";
const visit = (id: string, more: Partial<StoredVisit> = {}): StoredVisit => ({ id, itemId: "idea", date: "2026-05-01", rating: 4, note: "nice", companions: "Sam", photos: [], wouldAgain: "yes", actualSpend: "", highlight: "", visitStatus: "visited", ...more });

function server(table = true) {
  const rows = new Map<string, VisitRow>(), photos: string[] = [];
  const log: string[] = [];
  let refuse = false, broken = false;
  return {
    rows, photos, log, set: (next: { refuse?: boolean; broken?: boolean }) => { refuse = next.refuse ?? refuse; broken = next.broken ?? broken; },
    remote: {
      listVisits: async () => (table ? [...rows.values()] : null),
      putVisit: async (id: string, data: VisitData | null, itemId: string) => { if (broken) throw new Error("no connection"); log.push(`${data ? "put" : "delete"} ${id}`); rows.set(id, { id, item_id: itemId, data: data ? JSON.parse(JSON.stringify(data)) : {}, deleted: !data }); },
      uploadPhoto: async (path: string) => { if (refuse) throw new PhotoRefused("too big"); photos.push(path); },
    },
  };
}
function phone(visits: StoredVisit[] = []) {
  const kept = { visits, visitState: null as VisitState | null, visitsGone: [] as string[], state: null as SyncState | null };
  return { kept, store: { read: () => ({ ...kept }), write: (changes: Partial<typeof kept>) => { Object.assign(kept, changes); return true; } },
    remove(id: string) { kept.visits = kept.visits.filter((entry) => entry.id !== id); kept.visitsGone = [...kept.visitsGone, id]; },
    change(id: string, more: Partial<StoredVisit>) { kept.visits = kept.visits.map((entry) => (entry.id === id ? { ...entry, ...more } : entry)); } };
}

describe("whole visits between devices", () => {
  it("brings every visit with its rating, company and spend to a second phone", async () => {
    const cloud = server(), a = phone([visit("v1", { actualSpend: "€20" }), visit("v2", { date: "2026-03-01", rating: 5 }), visit("v3", { itemId: "food-0", date: "" })]), b = phone();
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID);
    expect(b.kept.visits.map((entry) => [entry.id, entry.rating, entry.companions, entry.actualSpend])).toEqual([["v1", 4, "Sam", "€20"], ["v2", 5, "Sam", ""], ["v3", 4, "Sam", ""]]);
    const sent = cloud.log.length;
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID);
    expect(cloud.log).toHaveLength(sent);
    expect(visitsWaiting(a.kept.visits, a.kept.visitState, a.kept.visitsGone)).toBe(0);
  });
  it("never sends the private note, and keeps it here when the visit changes elsewhere", async () => {
    const cloud = server(), a = phone([visit("v1", { privateNote: "secret" })]), b = phone();
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID);
    expect(JSON.stringify([...cloud.rows.values()])).not.toContain("secret");
    b.change("v1", { rating: 2 }); await syncVisits(b.store, cloud.remote, UID); await syncVisits(a.store, cloud.remote, UID);
    expect(a.kept.visits[0]).toMatchObject({ rating: 2, privateNote: "secret" });
  });
  it("puts changes from two phones together", async () => {
    const cloud = server(), a = phone([visit("v1")]), b = phone();
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID);
    a.change("v1", { note: "from a" }); b.change("v1", { rating: 1, companions: "Noor" });
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID); await syncVisits(a.store, cloud.remote, UID);
    for (const device of [a, b]) expect(device.kept.visits[0]).toMatchObject({ note: "from a", rating: 1, companions: "Noor" });
  });
  it("deletes elsewhere only what was deleted by hand", async () => {
    const cloud = server(), a = phone([visit("v1"), visit("v2", { date: "2026-04-01" })]), b = phone();
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID);
    a.remove("v1"); await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID);
    expect(b.kept.visits.map((entry) => entry.id)).toEqual(["v2"]);
    expect(a.kept.visitsGone).toEqual([]);
    // Lost, not deleted: a cleared browser, an older backup.
    a.kept.visits = []; await syncVisits(a.store, cloud.remote, UID);
    expect(a.kept.visits.map((entry) => entry.id)).toEqual(["v2"]);
    expect(cloud.rows.get("v2")!.deleted).toBe(false);
  });
  it("keeps a visit that was deleted there but changed here", async () => {
    const cloud = server(), a = phone([visit("v1")]), b = phone();
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID);
    a.remove("v1"); b.change("v1", { note: "still want this" });
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID); await syncVisits(a.store, cloud.remote, UID);
    for (const device of [a, b]) expect(device.kept.visits).toMatchObject([{ id: "v1", note: "still want this" }]);
  });
  it("does not double a visit the older sync already copied", async () => {
    const cloud = server(), a = phone([visit("v1", { photos: ["sb:user-1/idea/x.jpg"] })]), b = phone([visit("imported-idea", { rating: 0, companions: "", photos: ["sb:user-1/idea/x.jpg"] })]);
    b.kept.state = { uid: UID, base: { idea: { date: "2026-05-01", note: "nice", rec: null, paths: [], fav: false, noteFrom: "imported-idea" } }, conflicts: {}, failures: 0 };
    await syncVisits(b.store, cloud.remote, UID);
    expect(cloud.log).toEqual([]);
    await syncVisits(a.store, cloud.remote, UID); await syncVisits(b.store, cloud.remote, UID);
    expect(b.kept.visits).toMatchObject([{ id: "v1", rating: 4, companions: "Sam" }]);
    expect(b.kept.state!.base.idea.noteFrom).toBe("v1");
  });
  it("joins a copy that got its own rating with the real visit", async () => {
    const cloud = server(), b = phone([visit("imported-idea", { rating: 5, companions: "" })]), a = phone([visit("v1", { rating: 0 })]);
    for (const device of [b, a, b, a]) await syncVisits(device.store, cloud.remote, UID);
    for (const device of [a, b]) expect(device.kept.visits).toMatchObject([{ id: "v1", rating: 5, companions: "Sam" }]);
    expect(cloud.rows.get("imported-idea")!.deleted).toBe(true);
  });
  it("uploads photos first, and still sends the visit when a photo is refused", async () => {
    const cloud = server(), a = phone([visit("v1", { photos: [OTHER] })]);
    await syncVisits(a.store, cloud.remote, UID);
    expect((cloud.rows.get("v1")!.data as VisitData).photos).toEqual(cloud.photos);
    expect(a.kept.visits[0].photos).toEqual([OTHER]);
    const strict = server(), c = phone([visit("v9", { photos: [OTHER] })]); strict.set({ refuse: true });
    await syncVisits(c.store, strict.remote, UID);
    expect((strict.rows.get("v9")!.data as VisitData).photos).toEqual([]);
    expect(c.kept.visits[0].photos).toEqual([OTHER]);
    expect(visitsWaiting(c.kept.visits, c.kept.visitState, [])).toBe(0);
  });
  it("tries again after a failure, and does nothing without the table", async () => {
    const cloud = server(), a = phone([visit("v1")]); cloud.set({ broken: true });
    expect((await syncVisits(a.store, cloud.remote, UID)).error).toMatch(/no connection/);
    expect(visitsWaiting(a.kept.visits, a.kept.visitState, [])).toBe(1);
    cloud.set({ broken: false }); expect((await syncVisits(a.store, cloud.remote, UID)).error).toBeNull(); expect(cloud.rows.size).toBe(1);
    const none = phone([visit("v1")]); expect(await syncVisits(none.store, server(false).remote, UID)).toEqual({ error: null });
    expect(visitsWaiting(none.kept.visits, none.kept.visitState, [])).toBe(0); expect(none.kept.visits).toHaveLength(1);
  });
  it("starts over for another account and trusts nothing odd from the server", () => {
    expect(readVisit(UID, { id: "x", item_id: "idea", deleted: false, data: { rating: 99, date: "2026-01-01", photos: ["someone-else/a.jpg", "user-1/../b.jpg", "user-1/idea/ok.jpg"], wouldAgain: "<b>" } })).toMatchObject({ rating: 0, photos: ["user-1/idea/ok.jpg"], wouldAgain: "" });
    expect(readVisit(UID, { id: "x", item_id: "idea", deleted: false, data: { date: "soon" } })).toBeNull();
    const a = dataOf(UID, visit("v")); expect(combine(a, a, { ...a, note: "" }).note).toBe("");
  });
});
