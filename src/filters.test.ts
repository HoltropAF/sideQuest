import { describe, expect, it } from "vitest";
import "./data/builtIn";
import { flip, matches, options, townsOf } from "./filters";
import { type Item } from "./types";

const item = (id: string, category: string, area: string): Item => ({ id, name: id, category, area, kind: "activity", note: "", icon: "", recommended: true });
const items = [item("a", "Workshops", "Utrecht"), item("b", "Workshops", "Breda"), item("c", "Games", "Utrecht"), item("d", "Games", "Thuis"), item("e", "Shows", "Location needed")];

describe("filters", () => {
  it("knows the town, home, and no place", () => {
    expect(items.map((entry) => townsOf(entry)[0])).toEqual(["Utrecht", "Breda", "Utrecht", "At home", "No place yet"]);
  });
  it("adds up within a tab and narrows across tabs", () => {
    const ids = (what: string[], where: string[]) => items.filter((entry) => matches(entry, { what, where })).map((entry) => entry.id).join("");
    expect(ids([], [])).toBe("abcde");
    expect(ids(["Workshops", "Games"], [])).toBe("abcd");
    expect(ids(["Workshops", "Games"], ["Utrecht"])).toBe("ac");
  });
  it("counts each row by the ticks in the other tab and keeps a ticked row", () => {
    expect(options(items, { what: ["Shows"], where: ["Utrecht"] }, "what")).toEqual([{ value: "Games", count: 1 }, { value: "Workshops", count: 1 }, { value: "Shows", count: 0 }]);
    expect(options(items, { what: [], where: [] }, "where").map((row) => row.value)).toEqual(["Utrecht", "At home", "Breda", "No place yet"]);
    expect(options(items, { what: [], where: [] }, "what", ["Shows"])[0].value).toBe("Shows");
  });
  it("flips a tick", () => { expect(flip(["a"], "a")).toEqual([]); expect(flip(["a"], "b")).toEqual(["a", "b"]); });
});
