import { describe, expect, it } from "vitest";
import { badgeStats, badges, closest, earnedKeys, evaluate, evaluateAll, levelOf, type BadgeInput, type BadgeVisit } from "./badges";

const item = (id: string) => ({ id, kind: id.startsWith("f") ? "food" as const : "activity" as const, category: id.startsWith("f") ? "Wine bar" : "Culture", area: id.endsWith("2") ? "West" : "Centrum" });
const input = (visits: BadgeVisit[], more: Partial<BadgeInput> = {}): BadgeInput => ({ visits, item, added: 0, favourites: 0, priority: 0, flags: {}, ...more });
const visit = (itemId: string, date: string, more: Partial<BadgeVisit> = {}): BadgeVisit => ({ itemId, date, ...more });

describe("badges", () => {
  it("counts visits, kinds, areas and people from what is logged", () => {
    const stats = badgeStats(input([
      visit("f1", "2026-01-10", { rating: 5, note: "good", photos: ["a"], companions: "Sam, Noor" }),
      visit("a2", "2026-02-14", { rating: 5, companions: "sam" }),
      visit("f1", "2026-03-01", { rating: 5 }),
    ]));
    expect(stats).toMatchObject({ visits: 3, ideas: 2, food: 2, activities: 1, areas: 2, again: 2, friends: 2, buddy: 2, full: 1, monthStreak: 3, hatTrick: 1, fiveStars: 3 });
  });
  it("gives a tier for each threshold passed and says what comes next", () => {
    const quester = badges.find((badge) => badge.id === "quester")!;
    expect(evaluate(quester, { visits: 4 })).toMatchObject({ tier: 0, next: 5 });
    expect(evaluate(quester, { visits: 16 })).toMatchObject({ tier: 2, next: 30, xp: 30 });
    expect(evaluate(quester, { visits: 500 })).toMatchObject({ tier: 5, next: null, progress: 1 });
  });
  it("hides a secret until it is earned", () => {
    const all = evaluateAll(input([]));
    expect(all.find((earned) => earned.badge.id === "treasure")!.hidden).toBe(true);
    expect(evaluateAll(input([], { treasures: 4 })).find((earned) => earned.badge.id === "digger")!.hidden).toBe(true);
    expect(evaluateAll(input([], { treasures: 16 })).find((earned) => earned.badge.id === "digger")).toMatchObject({ hidden: false, tier: 2, next: 30 });
    expect(evaluateAll(input([], { flags: { treasure: true } })).find((earned) => earned.badge.id === "treasure")).toMatchObject({ hidden: false, tier: 1 });
  });
  it("spots a date that reads the same backwards, and two visits on one day", () => {
    const stats = badgeStats(input([visit("a1", "2020-02-02"), visit("f1", "2020-02-02")]));
    expect(stats.mirror).toBe(1);
    expect(stats.doubleDay).toBe(1);
  });
  it("turns points into levels: 0, 50, 150, 300", () => {
    expect(levelOf(0)).toMatchObject({ level: 1, title: "Wanderer", to: 50 });
    expect(levelOf(49).level).toBe(1);
    expect(levelOf(50).level).toBe(2);
    expect(levelOf(300)).toMatchObject({ level: 4, title: "Explorer" });
  });
  it("lists what is earned by badge and tier, and the nearest unfinished ones", () => {
    const all = evaluateAll(input([visit("f1", "2026-01-10", { note: "x" }), visit("f1", "2026-01-11"), visit("f1", "2026-01-12")]));
    expect(earnedKeys(all)).toEqual(expect.arrayContaining(["first:1", "foodie:1", "notes:1", "busy:1", "again:1"]));
    expect(closest(all).length).toBe(3);
    expect(closest(all).every((earned) => earned.next && earned.value > 0)).toBe(true);
  });
  it("has no two badges with the same id", () => {
    expect(new Set(badges.map((badge) => badge.id)).size).toBe(badges.length);
  });
});
