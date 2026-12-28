import { describe, expect, it } from "vitest";
import { fit, rankIdeas, setting } from "./suggest";
import { type Item, type WeatherInfo } from "./types";

const utrecht = { latitude: 52.09, longitude: 5.12 };
const noon = new Date("2026-06-10T12:00:00"), night = new Date("2026-06-10T20:00:00"), saturday = new Date("2026-06-13T11:00:00");
const rain: WeatherInfo = { label: "Rainy", temperature: 9, icon: "rain" }, sun: WeatherInfo = { label: "Clear", temperature: 22, icon: "sun" };
const item = (id: string, name: string, category: string, area: string, more: Partial<Item> = {}): Item => ({ id, name, category, area, kind: "activity", note: "", icon: "", recommended: true, ...more });
const museum = item("m", "Glass museum", "Culture & museums", "Utrecht"), beach = item("b", "Blokarten", "Active & adventure", "Strand"), kit = item("k", "String kit", "At home", "Thuis"), park = item("p", "Fun park", "Attractions & day trips", "Groningen", { duration: "Dag" });

describe("suggestions that fit", () => {
  it("knows indoors from outdoors", () => {
    expect([museum, beach, kit, park].map(setting)).toEqual(["in", "out", "in", "out"]);
  });
  it("prefers indoors in the rain and outdoors in the sun, and says why", () => {
    const wet = { weather: rain, here: null, now: noon }, dry = { weather: sun, here: null, now: noon };
    expect(fit(museum, wet).points).toBeGreaterThan(fit(beach, wet).points);
    expect(fit(museum, wet).reasons).toContain("Good for a rainy day");
    expect(fit(beach, dry).reasons).toContain("Nice weather for it");
  });
  it("prefers what is near, and only when it knows where you are", () => {
    expect(fit(museum, { weather: null, here: utrecht, now: noon }).reasons).toEqual(["In your town"]);
    expect(fit(park, { weather: null, here: utrecht, now: noon }).points).toBeLessThan(0);
    expect(fit(museum, { weather: null, here: null, now: noon })).toEqual({ points: 0, reasons: [] });
  });
  it("leaves whole days for the day, and likes them at the weekend", () => {
    expect(fit(park, { weather: null, here: null, now: night }).points).toBeLessThan(0);
    expect(fit(park, { weather: null, here: null, now: saturday }).reasons).toEqual(["A day out for the weekend"]);
    expect(fit(kit, { weather: null, here: null, now: night }).reasons).toEqual(["No need to go out"]);
  });
  it("keeps flagged ideas first and the order the same for one session", () => {
    const wet = { weather: rain, here: utrecht, now: noon };
    expect(rankIdeas([museum, beach, kit], (id) => id === "b", wet, 0.4)[0].id).toBe("b");
    expect(rankIdeas([museum, beach, kit], () => false, wet, 0.4)).toEqual(rankIdeas([museum, beach, kit], () => false, wet, 0.4));
  });
});
