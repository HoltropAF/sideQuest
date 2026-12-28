// Weather for a spot on the map. It starts in Amsterdam, moves to where you are
// when the device says so, and follows the map once you drag it far enough.
import { type WeatherInfo } from "./types";

export type Spot = { latitude: number; longitude: number };
export const AMSTERDAM: Spot = { latitude: 52.3676, longitude: 4.9041 };
// A new spot only counts when it is this far from the last one, so a small drag
// or a walk round the block asks nothing.
export const WEATHER_STEP_KM = 10;

export function distanceKm(a: Spot, b: Spot) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad, dLng = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// The spot to show the weather for: the new one when it is far enough, else the old.
export const nextSpot = (current: Spot, wanted: Spot): Spot =>
  distanceKm(current, wanted) >= WEATHER_STEP_KM ? wanted : current;

// The name of a city from the list near the spot, or nothing: no lookup is made for it.
export function nearCity(spot: Spot, cities: Array<Spot & { city: string }>, withinKm = 15): string {
  let best = "", least = withinKm;
  for (const station of cities) {
    const far = distanceKm(spot, station);
    if (far <= least) { least = far; best = station.city; }
  }
  return best;
}

// Two decimals is about a kilometre: enough for the weather, and no more exact
// than that leaves the device.
export const weatherUrl = (spot: Spot) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${spot.latitude.toFixed(2)}&longitude=${spot.longitude.toFixed(2)}&current=temperature_2m,weather_code&timezone=auto`;

export function readWeather(data: { current?: { temperature_2m?: number; weather_code?: number } }): WeatherInfo | null {
  if (typeof data.current?.temperature_2m !== "number") return null;
  const code = data.current.weather_code ?? 3;
  const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
  const label = snow ? "Snow" : code === 0 ? "Clear skies" : code <= 3 ? "Partly cloudy" : code >= 51 && code <= 99 ? "Rainy weather" : "Cloudy weather";
  const icon: WeatherInfo["icon"] = code === 0 ? "sun" : code >= 51 && code <= 99 ? "rain" : "cloud";
  return { label, temperature: Math.round(data.current.temperature_2m), icon, ...(snow ? { snow } : {}) };
}
