import { beforeEach, describe, expect, it } from "vitest";
import { commitDelete, PENDING_KEY, hiddenVisitIds } from "./pendingDelete";

const memory = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
  removeItem: (key: string) => void memory.delete(key),
} as Storage;
const set = (key: string, value: unknown) => memory.set(key, JSON.stringify(value));
const get = (key: string) => JSON.parse(memory.get(key) ?? "null");
const visit = { id: "v1", itemId: "idea", date: "2026-05-01", rating: 4, note: "n" };

describe("delayed delete", () => {
  beforeEach(() => {
    memory.clear();
    set("sq-items", [{ id: "idea", name: "A" }, { id: "draft", name: "B", draft: true }]);
    set("sq-saved", ["idea", "other"]);
    set("sq-visits", [visit]);
    set(PENDING_KEY, { any: true });
  });

  it("removes a draft only", () => {
    commitDelete({ kind: "draft", id: "draft", label: "B" });
    expect(get("sq-items")).toHaveLength(1);
    expect(get("sq-visits")).toHaveLength(1);
    expect(get(PENDING_KEY)).toBeNull();
  });

  it("removes an idea with its visits and favourite, and queues the server", () => {
    commitDelete({ kind: "idea", id: "idea", label: "A", remote: true });
    expect(get("sq-items").map((item: { id: string }) => item.id)).toEqual(["draft"]);
    expect(get("sq-saved")).toEqual(["other"]);
    expect(get("sq-visits")).toEqual([]);
    expect(get("sq-deleted-ideas")).toEqual(["idea"]);
    expect(get("sq-visits-gone")).toEqual(["v1"]);
  });

  it("removes several ideas together and queues only those on the server", () => {
    set("sq-items", [{ id: "idea", name: "A" }, { id: "two", name: "C" }, { id: "stays", name: "D" }]);
    commitDelete({ kind: "ideas", ideas: [{ id: "idea", remote: true }, { id: "two", remote: false }], label: "2 ideas" });
    expect(get("sq-items").map((item: { id: string }) => item.id)).toEqual(["stays"]);
    expect(get("sq-saved")).toEqual(["other"]);
    expect(get("sq-visits")).toEqual([]);
    expect(get("sq-deleted-ideas")).toEqual(["idea"]);
    expect(get(PENDING_KEY)).toBeNull();
  });

  it("removes one visit and clears the server's copy of it", () => {
    set("sq-remote-rows", [{ id: "idea", name: "A", visited_at: "2026-05-01" }]);
    commitDelete({ kind: "visit", id: "v1", label: "A", builtIn: false });
    expect(get("sq-visits")).toEqual([]);
    expect(get("sq-idea-edits").idea).toMatchObject({ visited_at: null });
  });

  it("removes several visits at once, and clears the server's copy where it holds one", () => {
    const visits = [["v1", "idea", "2026-05-01"], ["v2", "idea", "2026-04-01"], ["v3", "two", "2026-03-01"]].map(([id, itemId, date]) => ({ id, itemId, date, rating: 5, note: "" }));
    set("sq-visits", visits);
    set("sq-visits-gone", ["older"]);
    set("sq-remote-rows", [{ id: "idea", name: "A", visited_at: "2026-05-01" }, { id: "two", name: "C", visited_at: null }]);
    const pending = { kind: "visits" as const, visits: [{ id: "v1", builtIn: false }, { id: "v3", builtIn: false }], label: "2 memories" };
    expect(hiddenVisitIds(pending)).toEqual(["v1", "v3"]);
    commitDelete(pending);
    expect(get("sq-visits").map((visit: { id: string }) => visit.id)).toEqual(["v2"]);
    expect(get("sq-visits-gone")).toEqual(["older", "v1", "v3"]);
    expect(get("sq-idea-edits").idea).toMatchObject({ visited_at: null });
    expect(get("sq-idea-edits").two).toBeUndefined();
  });

  it("does nothing for a visit that is already gone", () => {
    set("sq-visits", []);
    expect(commitDelete({ kind: "visit", id: "v1", label: "A", builtIn: false })).toEqual({});
  });
});
