// What and where: the two questions every filter in the app asks. Within one question
// the ticks add up (workshops or games); the two together narrow (and in Utrecht).
import { itemLocations } from "./data/places";
import { type Item } from "./types";

export const HOME = "At home", NOWHERE = "No place yet";
export type Picked = { what: string[]; where: string[] };
export const nothingPicked: Picked = { what: [], where: [] };
export type Option = { value: string; count: number };

// The towns of an idea. Without a spot on the map, what was typed; "Thuis" is home.
export function townsOf(item: Item): string[] {
  const typed = item.area.trim(), home = /^(thuis|at home|home)$/i.test(typed);
  if (home) return [HOME];
  const towns = [...new Set(itemLocations(item).map((place) => place.city).filter((town) => town && town !== "Other"))];
  return towns.length ? towns : typed && typed !== "Location needed" ? [typed] : [NOWHERE];
}

const inWhat = (item: Item, picked: Picked) => !picked.what.length || picked.what.includes(item.category);
const inWhere = (item: Item, picked: Picked) => !picked.where.length || townsOf(item).some((town) => picked.where.includes(town));
export const matches = (item: Item, picked: Picked) => inWhat(item, picked) && inWhere(item, picked);

export const flip = (list: string[], value: string) => list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];

// The rows of one tab with how many ideas each has, given the ticks in the other tab.
// A ticked row stays, also when nothing is left in it. `first` go on top, in their order.
export function options(items: Item[], picked: Picked, side: "what" | "where", first: string[] = []): Option[] {
  const counts = new Map<string, number>(picked[side].map((value) => [value, 0]));
  for (const item of items) {
    if (!(side === "what" ? inWhere : inWhat)(item, picked)) continue;
    for (const value of side === "what" ? [item.category] : townsOf(item)) counts.set(value, (counts.get(value) || 0) + 1);
  }
  const rank = (value: string) => first.includes(value) ? first.indexOf(value) : value === NOWHERE ? 1000 : 500;
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => rank(a.value) - rank(b.value) || b.count - a.count || a.value.localeCompare(b.value));
}
