// When a log is a first. Pure: it says which milestones were just reached.
export type Logged = { itemId: string; date: string };

const ideaSteps = [10, 25, 50];
const milestoneText: Record<string, string> = {
  "first-visit": "Your first visit. The map starts here.",
  "ideas-10": "10 ideas done. You are on a roll.",
  "ideas-25": "25 ideas done. Quest veteran.",
  "ideas-50": "50 ideas done. Legend.",
};

const ideas = (visits: Logged[]) => new Set(visits.map((visit) => visit.itemId));
export const monthKey = (date: Date) => `month-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

// A milestone is reached when the number of different ideas done crosses it, and is
// shown once: the keys in `celebrated` are skipped. Editing a log reaches nothing.
export function reached(before: Logged[], after: Logged[], celebrated: string[], today: Date): string[] {
  const was = ideas(before).size, now = ideas(after).size;
  if (now <= was) return [];
  const keys: string[] = [];
  if (was === 0) keys.push("first-visit");
  for (const step of ideaSteps) if (was < step && now >= step) keys.push(`ideas-${step}`);
  const month = today.getFullYear() * 100 + today.getMonth() + 1;
  const inMonth = (visits: Logged[]) => ideas(visits.filter((visit) => Number(visit.date.slice(0, 4)) * 100 + Number(visit.date.slice(5, 7)) === month)).size;
  if (inMonth(before) === 0 && inMonth(after) > 0) keys.push(monthKey(today));
  return keys.filter((key) => !celebrated.includes(key));
}

export const textFor = (key: string) => milestoneText[key] ?? "The first idea this month. Fresh start.";

// How many different ideas were done in a month, for the progress bar.
export function doneInMonth(visits: Logged[], today: Date): number {
  const prefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  return ideas(visits.filter((visit) => visit.date.startsWith(prefix))).size;
}
