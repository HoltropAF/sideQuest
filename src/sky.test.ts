import { describe, expect, it } from "vitest";
import { skyFor } from "./sky";
import { readWeather } from "./weather";

describe("the sky in the landscapes", () => {
  it("is dark earlier in winter than in summer", () => {
    expect(skyFor(null, new Date("2026-12-27T18:00:00")).night).toBe(true);
    expect(skyFor(null, new Date("2026-06-27T18:00:00")).night).toBe(false);
  });
  it("follows rain and snow", () => {
    const at = new Date("2026-06-27T12:00:00"), sky = (weather_code: number) => skyFor(readWeather({ current: { temperature_2m: 2, weather_code } }), at).fall;
    expect([sky(0), sky(61), sky(73)]).toEqual(["", "rain", "snow"]);
  });
});
