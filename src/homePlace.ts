import { itemLocations } from "./data/places";
import { HOME, townsOf } from "./filters";
import { read } from "./storage";
import { type Item, type ItemLocation } from "./types";

// Where you live, if you set it on Profile ("sq-home-place"). Kept on this device:
// not synced and not in a backup.
export function homePlace(): ItemLocation | null {
  const stored = read<ItemLocation | null>("sq-home-place", null);
  return stored && Number.isFinite(stored.latitude) && Number.isFinite(stored.longitude) ? stored : null;
}

// Where an idea goes on the Home map: its own places, or your home for something you do at home.
export function spotsOf(item: Item, home: ItemLocation | null): ItemLocation[] {
  const own = itemLocations(item);
  return !own.length && home && (item.category === HOME || townsOf(item).includes(HOME)) ? [home] : own;
}
