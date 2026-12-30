import { beforeEach, describe, expect, it } from "vitest";
import { evaluateAll, type BadgeInput } from "../badges";
import { lostBadges, lostOne, restoreTrials, trialCount } from "./trials";

const data = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } } });

describe("trial and error", () => {
  beforeEach(() => data.clear());
  it("counts a delete that took a badge with it", () => {
    expect(trialCount()).toBe(0);
    lostOne(); lostOne();
    expect(trialCount()).toBe(2);
    expect(lostBadges(["first:1", "foodie:1"], ["first:1"])).toBe(true);
    expect(lostBadges(["first:1"], ["first:1", "foodie:1"])).toBe(false);
  });
  it("never goes down with a backup", () => {
    lostOne();
    restoreTrials("x"); restoreTrials(-3); restoreTrials(undefined);
    expect(trialCount()).toBe(1);
    restoreTrials(4);
    expect(trialCount()).toBe(4);
  });
  it("is a secret until it happens", () => {
    const badge = (trials: number) => evaluateAll({ visits: [], item: () => undefined, added: 0, favourites: 0, priority: 0, flags: {}, trials } as BadgeInput).find((earned) => earned.badge.id === "trial")!;
    expect(badge(0).hidden).toBe(true);
    expect(badge(3)).toMatchObject({ hidden: false, tier: 2, value: 3 });
  });
});
