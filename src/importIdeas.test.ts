import { beforeEach, describe, expect, it } from "vitest";
import { addImported, IMPORT_UNDO_MS, MAX_FILE_BYTES, MAX_IDEAS, parseIdeas, planImport, releaseImported, undoImported } from "./importIdeas";
import { rowToItem } from "./data/places";
import { runSync, type Remote, type Snapshot, type Store } from "./sync/engine";

const memory = new Map<string, string>();
let full = false;
globalThis.localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { if (full) throw new Error("full"); memory.set(key, value); },
  removeItem: (key: string) => void memory.delete(key),
} as Storage;
const set = (key: string, value: unknown) => memory.set(key, JSON.stringify(value));
const get = (key: string) => JSON.parse(memory.get(key) ?? "null");

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const idea = (n: number, extra: Record<string, unknown> = {}) => ({
  id: id(n), kind: "activity", name: `Paper lantern class ${n}`, category: "Workshops & tastings", area: "Leiden",
  note: "Fold a lantern.\nbook ahead · check first", icon: "✨", website: "https://example.test/lantern", price: "",
  tags: "Creative workshops, paper", recommended: true, draft: false, syncPending: true, locations: [], ...extra,
});
const file = (ideas: unknown[], extra: Record<string, unknown> = {}) => JSON.stringify({ app: "SideQuest", type: "ideas", version: 1, ideas, ...extra });

beforeEach(() => { memory.clear(); full = false; });

describe("reading an ideas file", () => {
  it("takes a good file, with or without background notes", () => {
    const [first, second] = parseIdeas(file([idea(1, { research: { why: "nice", who: ["solo"], status: "check" } }), idea(2)]));
    expect(first).toMatchObject({ id: id(1), kind: "activity", note: "Fold a lantern.\nbook ahead · check first", locations: [], price: "", draft: false, syncPending: true });
    expect(first).not.toHaveProperty("research");
    expect(second.name).toBe("Paper lantern class 2");
  });

  it("puts a price into the note, where it survives syncing", () => {
    expect(parseIdeas(file([idea(1, { price: "€€" })]))[0]).toMatchObject({ price: "", note: "Fold a lantern.\nbook ahead · check first\nPrice: €€" });
  });

  it.each([
    ["not json", "nope"],
    ["a backup", JSON.stringify({ app: "SideQuest", version: 1, customItems: [] })],
    ["another app", file([idea(1)], { app: "Other" })],
    ["a later version", file([idea(1)], { version: 2 })],
    ["extra things beside the ideas", file([idea(1)], { savedIds: [] })],
    ["no ideas", file([])],
    ["too many", file(Array.from({ length: MAX_IDEAS + 1 }, (_, n) => idea(n)))],
    ["too large", " ".repeat(MAX_FILE_BYTES + 1)],
  ])("refuses %s", (_, source) => {
    expect(() => parseIdeas(source)).toThrow();
  });

  it.each([
    ["an unknown field", { photo: "data:image/png;base64,AA" }],
    ["a proto field", JSON.parse('{"__proto__": {"a": 1}}')],
    ["a field named like a built-in one", { constructor: "x" }],
    ["a script link", { website: "javascript:alert(1)" }],
    ["a file link", { website: "file:///etc/passwd" }],
    ["a link with a password", { website: "https://a:b@example.test" }],
    ["a food place", { kind: "food" }],
    ["a made-up category", { category: "Secrets" }],
    ["a long name", { name: "x".repeat(121) }],
    ["a long note", { note: "x".repeat(1001) }],
    ["no name", { name: "  " }],
    ["a number as name", { name: 4 }],
    ["hidden direction marks", { name: "abc\u202Edef" }],
    ["an id of its own making", { id: "idea-1" }],
    ["map pins", { locations: [{ latitude: 1, longitude: 2 }] }],
    ["a draft", { draft: true }],
    ["unknown background notes", { research: { token: "x" } }],
  ])("refuses the whole file for %s", (_, extra) => {
    expect(() => parseIdeas(file([idea(1), idea(2, extra)]))).toThrow(/Idea 2/);
  });

  it("keeps an activity an activity after syncing", () => {
    const [tagged] = parseIdeas(file([idea(1, { name: "Evening at the harbour", category: "Other", tags: "sake bar, street food, evening" })]));
    expect(tagged.tags).toBe("evening");
    expect(rowToItem({ name: tagged.name, categories: ["Other", ...tagged.tags!.split(", ")] }).kind).toBe("activity");
    expect(parseIdeas(file([idea(1, { tags: "Food & drink workshops, baking" })]))[0].tags).toBe("Food & drink workshops, baking");
  });
});

describe("what is already there", () => {
  it("skips by id, by name and town, and repeats within the file", () => {
    const ideas = parseIdeas(file([idea(1), idea(2), idea(3, { area: "The Hague" }), idea(4), idea(5, { id: id(4) }), idea(6, { name: "Paper lantern class 4" }), idea(7, { name: "Paper lantern class 2", area: "Gouda" })]));
    const plan = planImport(ideas, [
      { id: "built-in", name: "  paper LANTERN class 2 ", area: "leiden" },
      { id: "other", name: "Paper lantern class 3", area: "Den Haag" },
    ], [id(1).toUpperCase()]);
    expect(plan.fresh.map((item) => item.id)).toEqual([id(4), id(7)]);
    expect(plan.skipped).toHaveLength(5);
  });

  it("matches the town of a stored location too", () => {
    const ideas = parseIdeas(file([idea(1)]));
    expect(planImport(ideas, [{ id: "a", name: "Paper lantern class 1", area: "Some street 1", locations: [{ city: "Leiden" }] }]).skipped).toHaveLength(1);
  });
});

describe("adding and undoing", () => {
  const mine = { id: "mine", name: "My own", kind: "activity", note: "keep me" };
  beforeEach(() => {
    set("sq-items", [mine]);
    set("sq-saved", ["mine"]);
    set("sq-visits", [{ id: "v1", itemId: "mine", date: "2026-05-01", rating: 5, note: "n" }]);
  });

  it("only appends, and touches no other key", () => {
    const before = [get("sq-saved"), get("sq-visits")];
    const result = addImported(parseIdeas(file([idea(1), idea(2)])), 1000)!;
    expect(result.ids).toEqual([id(1), id(2)]);
    expect(get("sq-items")).toMatchObject([mine, { id: id(1), holdUntil: 1000 + IMPORT_UNDO_MS }, { id: id(2) }]);
    expect(get("sq-items")[0]).toEqual(mine);
    expect([get("sq-saved"), get("sq-visits")]).toEqual(before);
    expect([...memory.keys()].sort()).toEqual(["sq-items", "sq-saved", "sq-visits"]);
    // A second time adds nothing.
    expect(addImported(parseIdeas(file([idea(1)])))!.ids).toEqual([]);
    expect(get("sq-items")).toHaveLength(3);
  });

  it("adds nothing when the storage is full", () => {
    full = true;
    expect(addImported(parseIdeas(file([idea(1)])))).toBeNull();
    expect(get("sq-items")).toEqual([mine]);
  });

  it("takes back exactly what it added", () => {
    const { ids } = addImported(parseIdeas(file([idea(1), idea(2)])))!;
    set("sq-saved", ["mine", id(1)]);
    expect(undoImported(ids)).toMatchObject({ removed: ids, kept: 0 });
    expect(get("sq-items")).toEqual([mine]);
    expect(get("sq-saved")).toEqual(["mine"]);
    expect(get("sq-visits")).toHaveLength(1);
  });

  it("keeps an idea that got a visit in the meantime", () => {
    const { ids } = addImported(parseIdeas(file([idea(1), idea(2)])))!;
    set("sq-visits", [{ id: "v2", itemId: id(2), date: "2026-12-16", rating: 4, note: "" }]);
    expect(undoImported(ids)).toMatchObject({ removed: [id(1)], kept: 1 });
    expect(get("sq-items")).toMatchObject([mine, { id: id(2) }]);
    expect(get("sq-items")[1]).not.toHaveProperty("holdUntil");
  });

  it("sends nothing while Undo is possible, and everything after", async () => {
    const sent: Array<Record<string, unknown>> = [];
    const remote = {
      listActivities: async () => [], listSaved: async () => [],
      insertActivity: async (row: Record<string, unknown>) => { sent.push(row); return row; },
    } as unknown as Remote;
    let snapshot: Snapshot = { items: [], saved: [], visits: [], rows: [], removals: [], edits: {}, deletions: [], gone: {}, state: null };
    const store: Store = { read: () => structuredClone(snapshot), write: (changes) => { snapshot = { ...snapshot, ...structuredClone(changes) }; return true; } };
    const { ids } = addImported(parseIdeas(file([idea(1)])))!;
    snapshot.items = get("sq-items").filter((item: { id: string }) => item.id !== "mine");
    await runSync(store, remote, "user");
    expect(sent).toEqual([]);
    snapshot.items = releaseImported(ids)!.filter((item) => item.id !== "mine");
    await runSync(store, remote, "user");
    expect(sent).toMatchObject([{ id: id(1), name: "Paper lantern class 1", price: null }]);
    expect(sent[0]).not.toHaveProperty("holdUntil");
  });
});
