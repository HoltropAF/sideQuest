// The small things about fun that go into a backup: a birthday and which milestones were shown.
// The settings themselves belong to this device and are not part of a backup.
import { read, write } from "../storage";
import { restoreTreasure, treasureCount } from "./treasure";
import { restoreTrials, trialCount } from "./trials";
import { parseBirthday, validBirthYear } from "./seasons";

type FunBackup = { birthday: string; birthYear?: number | null; celebrated: string[]; treasures?: number; trials?: number };

export const exportFun = (): FunBackup => ({ birthday: read<string>("sq-birthday", ""), birthYear: read<number | null>("sq-birth-year", null), celebrated: read<string[]>("sq-celebrated", []), treasures: treasureCount(), trials: trialCount() });

// Takes only what is valid; a backup without this part leaves what is on the device alone.
export function restoreFun(value: unknown) {
  if (!value || typeof value !== "object") return;
  const { birthday, birthYear, celebrated, treasures, trials } = value as Partial<FunBackup>;
  const entries: Record<string, unknown> = {};
  if (typeof birthday === "string" && (birthday === "" || parseBirthday(birthday))) {
    entries["sq-birthday"] = birthday;
    // An older backup has no year: keep the one here only if the day is the same.
    const year = birthYear !== undefined ? birthYear : birthday === read<string>("sq-birthday", "") ? read<number | null>("sq-birth-year", null) : null;
    entries["sq-birth-year"] = validBirthYear(year, birthday) ? year : null;
  }
  if (Array.isArray(celebrated)) entries["sq-celebrated"] = celebrated.filter((key) => typeof key === "string").slice(0, 500);
  if (Object.keys(entries).length) write(entries);
  restoreTreasure(treasures);
  restoreTrials(trials);
}
