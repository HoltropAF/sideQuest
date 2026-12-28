import { describe, expect, it } from "vitest";
import { AMSTERDAM, distanceKm, nearCity, nextSpot, readWeather, weatherUrl } from "./weather";

const UTRECHT = { latitude: 52.0907, longitude: 5.1214 };
const CITIES = [{ city: "Amsterdam", latitude: 52.379, longitude: 4.9 }, { city: "Utrecht", latitude: 52.089, longitude: 5.111 }];

describe("weather spot", () => {
  it("measures Amsterdam to Utrecht as about 35 km", () => {
    expect(distanceKm(AMSTERDAM, UTRECHT)).toBeGreaterThan(30);
    expect(distanceKm(AMSTERDAM, UTRECHT)).toBeLessThan(40);
  });
  it("keeps the spot for a small move and takes a far one", () => {
    const near = { latitude: AMSTERDAM.latitude + 0.03, longitude: AMSTERDAM.longitude };
    expect(nextSpot(AMSTERDAM, near)).toBe(AMSTERDAM);
    expect(nextSpot(AMSTERDAM, UTRECHT)).toBe(UTRECHT);
  });
  it("names a known city nearby and nothing in the middle of nowhere", () => {
    expect(nearCity(AMSTERDAM, CITIES)).toBe("Amsterdam");
    expect(nearCity(UTRECHT, CITIES)).toBe("Utrecht");
    expect(nearCity({ latitude: 60, longitude: 20 }, CITIES)).toBe("");
  });
  it("sends the spot to about a kilometre and no more exactly", () => {
    expect(weatherUrl({ latitude: 52.367612, longitude: 4.904138 })).toContain("latitude=52.37&longitude=4.90&");
  });
  it("reads the temperature and the kind of weather", () => {
    expect(readWeather({ current: { temperature_2m: 11.6, weather_code: 61 } })).toEqual({ label: "Rainy weather", temperature: 12, icon: "rain" });
    expect(readWeather({})).toBeNull();
  });
});
