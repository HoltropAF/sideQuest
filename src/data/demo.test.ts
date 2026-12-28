import { describe, expect, it } from "vitest";
import { demoVisits } from "../demoVisits";
import { demoIdeas } from "./demo";
import { itemLocations, withPlace } from "./places";

describe("the example ideas", () => {
  it("have ids of their own, a text and no photo or visit data", () => {
    expect(new Set(demoIdeas.map((item) => item.id)).size).toBe(demoIdeas.length);
    demoIdeas.forEach((item) => {
      expect(item.note.length).toBeGreaterThan(10);
      expect(item.photo).toBeUndefined();
      expect(item.website || "").not.toMatch(/[?&](gclid|gad_|utm_)|\/aclk/);
      expect(`${item.note} ${item.name}`).not.toMatch(/\b(ik|mijn|my|friends?)\b/i);
    });
  });
  it("are on the map, except what you do at home or on any beach", () => {
    expect(demoIdeas.filter((item) => !itemLocations(withPlace(item)).length).map((item) => item.area).sort()).toEqual(["Beach", "Home", "Home", "Home"]);
  });
  it("come with three visits in the past", () => {
    for (const now of [new Date(2026, 0, 2), new Date(2026, 11, 28), new Date(2027, 4, 9)]) {
      const visits = demoVisits(now);
      expect(visits.map((visit) => visit.itemId)).toEqual(["food-14", "demo-blokart", "demo-strawberry"]);
      visits.forEach((visit) => expect(new Date(`${visit.date}T00:00`).getTime()).toBeLessThan(now.getTime()));
      expect(visits[2].date.slice(5)).toBe("05-08");
    }
  });
});
