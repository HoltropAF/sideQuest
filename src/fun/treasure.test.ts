import { beforeEach, describe, expect, it } from "vitest";
import { digUp, restoreTreasure, treasureCount, treasureHides } from "./treasure";

const data = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } } });

describe("the X on the map", () => {
  beforeEach(() => data.clear());
  it("waits for ten visits, and then for the first find", () => {
    expect(treasureHides(9, 0)).toBe(false);
    expect(treasureHides(10, 0.99)).toBe(true);
  });
  it("comes back now and then, five times a day at most", () => {
    expect(digUp("2026-05-01")).toEqual({ count: 1, first: true, last: false });
    expect(treasureHides(10, 0.99, "2026-05-01")).toBe(false);
    expect(treasureHides(10, 0.1, "2026-05-01")).toBe(true);
    for (let find = 2; find <= 5; find++) expect(digUp("2026-05-01")).toEqual({ count: find, first: false, last: find === 5 });
    expect(treasureHides(10, 0, "2026-05-01")).toBe(false);
    expect(treasureHides(10, 0, "2026-05-02")).toBe(true);
    expect(digUp("2026-05-02")).toMatchObject({ count: 6, last: false });
  });
  it("changes the colour only the first time, and counts an earlier find", () => {
    data.set("sq-treasure", "true");
    data.set("sq-accent", '"plum"');
    expect(treasureCount()).toBe(1);
    expect(digUp("2026-05-01")).toMatchObject({ count: 2, first: false });
    expect(data.get("sq-accent")).toBe('"plum"');
  });
  it("takes the higher number from a backup", () => {
    digUp("2026-05-01");
    restoreTreasure(12);
    expect(treasureCount()).toBe(12);
    restoreTreasure("nonsense");
    restoreTreasure(3);
    expect(treasureCount()).toBe(12);
  });
});
