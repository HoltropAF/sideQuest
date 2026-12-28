// What the sky looks like now, for the little landscapes: day or night, rain or snow.
import { useSyncExternalStore } from "react";
import { type WeatherInfo } from "./types";

type Sky = { night: boolean; fall: "" | "rain" | "snow"; clouds: boolean; winter: boolean };

// Roughly when it gets light and dark in the Netherlands, by month.
const light = [[8.5, 17], [7.7, 18], [6.8, 18.8], [6.5, 20.6], [5.7, 21.4], [5.3, 22], [5.6, 21.8], [6.4, 21], [7.2, 19.8], [8, 18.6], [7.9, 17], [8.6, 16.5]];
export function skyFor(weather: WeatherInfo | null, now: Date): Sky {
  const hour = now.getHours() + now.getMinutes() / 60, [up, down] = light[now.getMonth()];
  return { night: hour < up || hour >= down, fall: weather?.snow ? "snow" : weather?.icon === "rain" ? "rain" : "", clouds: weather?.icon === "cloud" || weather?.icon === "rain", winter: [11, 0, 1].includes(now.getMonth()) };
}

let sky: Sky = skyFor(null, new Date());
const listeners = new Set<() => void>();
export function setSky(next: Sky) {
  if (JSON.stringify(next) === JSON.stringify(sky)) return;
  sky = next;
  listeners.forEach((listener) => listener());
}
export const useSky = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => sky);
