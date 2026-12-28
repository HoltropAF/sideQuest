import { describe, expect, it } from "vitest";
import { doneInMonth, monthKey, reached } from "./milestones";
import { pickIdea } from "./dice";
import { pick } from "./phrases";
import { activeSeasons, ageToday, validBirthYear, easterSunday, inWindow, isBirthday, kingsDay, parseBirthday, previewSeason } from "./seasons";

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const v = (itemId: string, date = "2026-12-14") => ({ itemId, date });

describe("seasons", () => {
  it("runs a window over the new year", () => {
    expect(inWindow(d(2026, 12, 1), [12, 1], [1, 31])).toBe(true);
    expect(inWindow(d(2027, 1, 31), [12, 1], [1, 31])).toBe(true);
    expect(inWindow(d(2027, 2, 1), [12, 1], [1, 31])).toBe(false);
    expect(inWindow(d(2026, 11, 30), [12, 1], [1, 31])).toBe(false);
  });
  it("finds Easter", () => {
    expect(easterSunday(2026).getMonth()).toBe(3);
    expect(easterSunday(2026).getDate()).toBe(5);
    expect(easterSunday(2027).getDate()).toBe(28);
    expect(activeSeasons(d(2026, 4, 3))).toContain("easter");
    expect(activeSeasons(d(2026, 4, 6))).toContain("easter");
    expect(activeSeasons(d(2026, 4, 7))).not.toContain("easter");
  });
  it("moves King's Day off a Sunday", () => {
    expect(kingsDay(2026).getDate()).toBe(27);
    expect(kingsDay(2025).getDate()).toBe(26);
    expect(activeSeasons(d(2025, 4, 26))).toContain("kingsday");
  });
  it("names the other days", () => {
    expect(activeSeasons(d(2026, 10, 25))).toContain("halloween");
    expect(activeSeasons(d(2026, 10, 24))).not.toContain("halloween");
    expect(activeSeasons(d(2026, 2, 14))).toContain("valentine");
    expect(activeSeasons(d(2026, 12, 5))).toEqual(expect.arrayContaining(["snow", "sinterklaas"]));
    expect(activeSeasons(d(2026, 1, 1))).toEqual(expect.arrayContaining(["snow", "newyear"]));
    expect(activeSeasons(d(2026, 6, 15))).toEqual([]);
  });
  it("takes an optional year and tells the age on the day only", () => {
    const now = new Date(2026, 2, 9);
    expect(validBirthYear(1990, "03-09", now)).toBe(true);
    expect(validBirthYear(1899, "03-09", now)).toBe(false);
    expect(validBirthYear(2027, "03-09", now)).toBe(false);
    expect(validBirthYear(2001, "02-29", now)).toBe(false);
    expect(validBirthYear(2000, "02-29", now)).toBe(true);
    expect(ageToday(now, "03-09", 1990)).toBe(36);
    expect(ageToday(now, "03-10", 1990)).toBeNull();
    expect(ageToday(now, "03-09", null)).toBeNull();
    expect(ageToday(new Date(2026, 1, 28), "02-29", 2000)).toBe(26);
  });

  it("keeps a birthday as month and day", () => {
    expect(parseBirthday("03-09")).toEqual([3, 9]);
    expect(parseBirthday("13-01")).toBeNull();
    expect(parseBirthday("02-30")).toBeNull();
    expect(parseBirthday("1990-03-09")).toBeNull();
    expect(isBirthday(d(2026, 3, 9), "03-09")).toBe(true);
    expect(activeSeasons(d(2026, 3, 9), "03-09")).toContain("birthday");
    expect(activeSeasons(d(2026, 3, 10), "03-09")).not.toContain("birthday");
  });
  it("moves Feb 29 to Feb 28 in other years", () => {
    expect(isBirthday(d(2027, 2, 28), "02-29")).toBe(true);
    expect(isBirthday(d(2027, 3, 1), "02-29")).toBe(false);
    expect(isBirthday(d(2028, 2, 29), "02-29")).toBe(true);
    expect(isBirthday(d(2028, 2, 28), "02-29")).toBe(false);
  });
  it("previews only a known season", () => {
    expect(previewSeason("?season=halloween")).toBe("halloween");
    expect(previewSeason("?season=nonsense")).toBeNull();
    expect(previewSeason("")).toBeNull();
  });
});

describe("milestones", () => {
  const today = d(2026, 12, 14);
  it("celebrates the first visit and the first idea of the month", () => {
    expect(reached([], [v("a")], [], today)).toEqual(["first-visit", monthKey(today)]);
  });
  it("celebrates the 10th, 25th and 50th idea once", () => {
    const nine = Array.from({ length: 9 }, (_, i) => v(`i${i}`));
    expect(reached(nine, [...nine, v("ten")], [], today)).toEqual(["ideas-10"]);
    expect(reached(nine, [...nine, v("ten")], ["ideas-10"], today)).toEqual([]);
    const many = (n: number) => Array.from({ length: n }, (_, i) => v(`i${i}`));
    expect(reached(many(24), many(25), [], today)).toEqual(["ideas-25"]);
    expect(reached(many(49), many(50), [], today)).toEqual(["ideas-50"]);
  });
  it("counts different ideas, not visits, and ignores edits", () => {
    const before = [v("a"), v("b")];
    expect(reached(before, [...before, v("a")], [], today)).toEqual([]);
    expect(reached(before, before.map((x) => ({ ...x, date: "2026-12-01" })), [], today)).toEqual([]);
  });
  it("does not celebrate an old month or past thresholds on existing data", () => {
    const old = Array.from({ length: 12 }, (_, i) => v(`i${i}`, "2026-05-02"));
    expect(reached(old, [...old, v("new", "2026-05-03")], [], today)).toEqual([]);
    expect(reached(old, [...old, v("new")], [], today)).toEqual([monthKey(today)]);
  });
  it("counts the ideas done in a month", () => {
    expect(doneInMonth([v("a"), v("a"), v("b", "2026-11-30"), v("c", "")], d(2026, 12, 14))).toBe(1);
  });
});

describe("dice and phrases", () => {
  const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("prefers an idea that is not done", () => {
    expect(pickIdea(items, new Set(["a", "b"]), 0.9)?.id).toBe("c");
    expect(pickIdea(items, new Set(["a", "b", "c"]), 0)?.id).toBe("a");
    expect(pickIdea(items, new Set(), 0.999)?.id).toBe("c");
    expect(pickIdea([], new Set(), 0.5)).toBeUndefined();
  });
  it("picks a line by number", () => {
    expect(pick(["x", "y"], 3)).toBe("y");
    expect(pick(["x", "y"], -1)).toBe("y");
  });
});
