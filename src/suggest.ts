// Which idea fits this moment: the weather, how far away it is, and the time of day.
// Pure, so it can be tested; nothing about where you are leaves the device for it.
import { distanceKm, type Spot } from "./weather";
import { itemLocations } from "./data/places";
import { type Item, type WeatherInfo } from "./types";

type Moment = { weather: WeatherInfo | null; here: Spot | null; now: Date };
type Fit = { points: number; reasons: string[] };

const outdoorWords = /strand|beach|\bpark|garden|tuin|wandel|walk|hike|fiets|\bbike|blokart|kart|boat|\bboot|vaart|kayak|paddle|festival|openlucht|outdoor|rooftop|terras|drive.?in|markt|market|surf|boarden|buiten|efteling|walibi|route/i;
const indoorWords = /museum|escape|bioscoop|cinema|karaoke|quiz|\bvr\b|arcade|indoor|theat|workshop|spa\b/i;
const indoorCategories = /culture|shows|games|workshop|home/i;

export function setting(item: Pick<Item, "name" | "category" | "area" | "kind">): "in" | "out" | "either" {
  if (outdoorWords.test(`${item.name} ${item.area}`)) return "out";
  if (indoorWords.test(item.name) || indoorCategories.test(item.category) || item.kind === "food") return "in";
  return /attraction/i.test(item.category) ? "out" : "either";
}

const long = /^dag$|weekend|whole day|hele dag/i, short = /^(0-2|1-2|2-3)\b/;
const atHome = (item: Item) => /^(thuis|at home|home)$/i.test(item.area.trim());

function kmAway(item: Item, here: Spot | null): number | null {
  const places = itemLocations(item);
  return here && places.length ? Math.min(...places.map((place) => distanceKm(here, place))) : null;
}
const farText = (km: number, exact: boolean) => (km < 1 && exact ? "Around the corner" : km < 3 && !exact ? "In your town" : `${exact ? "" : "About "}${Math.max(1, Math.round(km))} km away`);

export function fit(item: Item, { weather, here, now }: Moment): Fit {
  const reasons: Array<[number, string]> = [];
  let points = 0;
  const add = (value: number, reason = "") => { points += value; if (reason && value > 0) reasons.push([value, reason]); };
  const place = setting(item), wet = weather?.icon === "rain", hour = now.getHours(), evening = hour >= 17 || hour < 4, weekend = [0, 6].includes(now.getDay());

  if (wet && place === "in") add(3, weather!.snow ? "Warm and dry on a snowy day" : "Good for a rainy day");
  if (wet && place === "out") add(-4);
  if (weather && !wet && place === "out" && !evening) {
    if (weather.temperature >= 15) add(3, "Nice weather for it");
    else if (weather.temperature < 5) add(-2);
  }

  const km = kmAway(item, here);
  if (km !== null) {
    const exact = itemLocations(item).some((spot) => spot.kind === "exact");
    add(km <= 3 ? 3 : km <= 12 ? 2 : km <= 35 ? 1 : km > 80 ? -2 : 0, farText(km, exact));
  } else if (atHome(item) && (wet || evening)) add(2, "No need to go out");

  if (evening) {
    if (item.duration && long.test(item.duration)) add(-4);
    else if (/shows/i.test(item.category)) add(2, "A good evening out");
    else if (item.kind === "food") add(1, "Dinner tonight?");
    else if (item.duration && short.test(item.duration)) add(1, "Short enough for tonight");
    if (/culture/i.test(item.category)) add(-2);
  } else if (weekend && ((item.duration && long.test(item.duration)) || /attraction/i.test(item.category))) add(2, "A day out for the weekend");

  return { points, reasons: reasons.sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, reason]) => reason) };
}

// A number from 0 to 1 that is the same for one idea all session, so the order holds
// still, yet two sessions do not start with the same idea.
function luck(id: string, seed: number) {
  let value = Math.floor(seed * 1e9) || 1;
  for (const sign of id) value = Math.imul(value ^ sign.charCodeAt(0), 16777619) >>> 0;
  return (value % 1000) / 1000;
}

// Ideas you flagged stay first; within both groups the best fit comes first, with some luck.
export function rankIdeas(ideas: Item[], flagged: (id: string) => boolean, moment: Moment, seed: number): Item[] {
  return ideas
    .map((item) => ({ item, first: flagged(item.id), score: fit(item, moment).points + luck(item.id, seed) * 3 }))
    .sort((a, b) => Number(b.first) - Number(a.first) || b.score - a.score)
    .map(({ item }) => item);
}
