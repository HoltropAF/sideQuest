// The idea the dice picked, so finishing it can be celebrated. Lives only while the app is open.
let target = "";
export const rolled = (id: string) => { target = id; };
export const finished = (id: string) => { const was = target === id; if (was) target = ""; return was; };

// Picks one idea that is not done yet, or any when everything is. `n` is a number from 0 to 1.
export function pickIdea<T extends { id: string }>(items: T[], doneIds: Set<string>, n: number): T | undefined {
  const fresh = items.filter((item) => !doneIds.has(item.id));
  const from = fresh.length ? fresh : items;
  return from[Math.min(from.length - 1, Math.floor(n * from.length))];
}
