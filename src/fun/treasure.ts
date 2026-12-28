// The X on the map. The first one waits after ten logged visits and gives the Treasure
// colour. After that it turns up now and then, at most five times a day.
import { read, write } from "../storage";
import { localDate } from "../visits";

const KEY = "sq-treasure-finds";
const PER_DAY = 5;
const CHANCE = 0.2;
type Finds = { count: number; day: string; today: number };

const stored = (): Finds => {
  const finds = read<Partial<Finds> | null>(KEY, null);
  // Whoever found it before it was counted has found it once.
  const count = Number(finds?.count) || (read<boolean>("sq-treasure", false) ? 1 : 0);
  return { count, day: String(finds?.day || ""), today: Number(finds?.today) || 0 };
};
export const treasureCount = () => stored().count;
const foundToday = (day: string) => { const finds = stored(); return finds.day === day ? finds.today : 0; };

// Whether an X lies on the map this time. `luck` is a number from 0 to 1.
export function treasureHides(visits: number, luck: number, day = localDate()): boolean {
  if (visits < 10) return false;
  if (!treasureCount()) return true;
  return luck < CHANCE && foundToday(day) < PER_DAY;
}

// Counts a find; null when this browser cannot store it. The first one also changes the colour.
export function digUp(day = localDate()): { count: number; first: boolean; last: boolean } | null {
  const count = treasureCount() + 1, today = foundToday(day) + 1, first = count === 1;
  if (!write({ [KEY]: { count, day, today }, "sq-treasure": true, ...(first ? { "sq-accent": "treasure" } : {}) })) return null;
  return { count, first, last: today >= PER_DAY };
}

// From a backup: never fewer than this device already has.
export function restoreTreasure(count: unknown) {
  const finds = stored(), next = Math.max(finds.count, Math.min(100000, Math.floor(Number(count)) || 0));
  if (next > finds.count) write({ [KEY]: { ...finds, count: next }, "sq-treasure": true });
}
