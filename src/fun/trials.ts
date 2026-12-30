// Trial and error: how often a badge went away with something you deleted. Kept on this device and in a backup.
import { read, write } from "../storage";

const KEY = "sq-trials";
export const trialCount = () => Math.max(0, Math.floor(Number(read<number>(KEY, 0))) || 0);
export const lostOne = () => write({ [KEY]: trialCount() + 1 });

// Whether badges are gone after a delete that was not taken back.
export const lostBadges = (before: string[], now: string[]) => before.some((key) => !now.includes(key));

// From a backup: never fewer than this device already has.
export function restoreTrials(count: unknown) {
  const next = Math.min(100000, Math.floor(Number(count)) || 0);
  if (next > trialCount()) write({ [KEY]: next });
}
