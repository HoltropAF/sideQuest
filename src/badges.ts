// Badges and levels, as SetTracker has them. Everything is worked out from what is
// already stored: visits, ideas, favourites. Nothing is saved but which badges were
// already celebrated, so deleting a visit can take a badge back (which counts for Trial and error). Only real visits
// count; nothing depends on money.
import { visitPhotos } from "./visits";
export type BadgeVisit = { itemId: string; date: string; rating?: number; note?: string; companions?: string; photos?: string[]; photo?: string; wouldAgain?: string };
export type BadgeItem = { id: string; kind: "activity" | "food"; category: string; area: string };
export type BadgeInput = { visits: BadgeVisit[]; item: (id: string) => BadgeItem | undefined; added: number; favourites: number; priority: number; flags: Record<string, boolean>; treasures?: number; trials?: number };

type Rarity = "common" | "uncommon" | "rare" | "epic";
export type Badge = { id: string; group: string; name: string; icon: string; metric: string; tiers: number[]; hint: string; unit: string; rarity: Rarity; secret?: boolean };
export const tierNames = ["Bronze", "Silver", "Gold", "Platinum", "Diamond"];
export const tierColours = ["#c98a4b", "#b8bec9", "#f2c14e", "#8fd3c8", "#8ab4f8"];
const xpFor: Record<Rarity, number> = { common: 10, uncommon: 20, rare: 40, epic: 80 };

const names = (text = "") => text.split(/,|&|\band\b|\+/i).map((name) => name.trim().toLowerCase()).filter(Boolean);
const most = (list: string[]) => { const count = new Map<string, number>(); list.forEach((key) => count.set(key, (count.get(key) || 0) + 1)); return Math.max(0, ...count.values()); };
const season = (month: number) => (month === 12 || month <= 2 ? "winter" : month <= 5 ? "spring" : month <= 8 ? "summer" : "autumn");

// Every number a badge can ask for.
export function badgeStats({ visits, item, added, favourites, priority, flags, treasures = 0, trials = 0 }: BadgeInput): Record<string, number> {
  const dated = visits.filter((visit) => /^\d{4}-\d{2}-\d{2}$/.test(visit.date)).sort((a, b) => a.date.localeCompare(b.date));
  const kinds = visits.map((visit) => item(visit.itemId));
  const months = [...new Set(dated.map((visit) => visit.date.slice(0, 7)))].sort();
  let streak = 0, run = 0, last = -2;
  months.forEach((key) => { const index = Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)); run = index === last + 1 ? run + 1 : 1; last = index; streak = Math.max(streak, run); });
  const perYear = new Map<string, Set<string>>();
  months.forEach((key) => perYear.set(key.slice(0, 4), new Set([...(perYear.get(key.slice(0, 4)) || []), key])));
  const photos = (visit: BadgeVisit) => visitPhotos(visit).length;
  let hat = 0, hatRun = 0;
  dated.forEach((visit) => { hatRun = visit.rating === 5 ? hatRun + 1 : 0; hat = Math.max(hat, hatRun); });
  const friends = visits.flatMap((visit) => [...new Set(names(visit.companions))]);
  return {
    visits: visits.length,
    ideas: new Set(visits.map((visit) => visit.itemId)).size,
    food: kinds.filter((kind) => kind?.kind === "food").length,
    activities: kinds.filter((kind) => kind?.kind === "activity").length,
    categories: new Set(kinds.map((kind) => kind?.category).filter(Boolean)).size,
    areas: new Set(kinds.map((kind) => kind?.area).filter(Boolean)).size,
    again: most(visits.map((visit) => visit.itemId)),
    busyMonth: most(dated.map((visit) => visit.date.slice(0, 7))),
    monthStreak: streak,
    monthsInYear: Math.max(0, ...[...perYear.values()].map((set) => set.size)),
    weekend: dated.filter((visit) => [0, 6].includes(new Date(`${visit.date}T12:00:00`).getDay())).length,
    seasons: new Set(dated.map((visit) => season(Number(visit.date.slice(5, 7))))).size >= 4 ? 1 : 0,
    doubleDay: most(dated.map((visit) => visit.date)) >= 2 ? 1 : 0,
    notes: visits.filter((visit) => visit.note?.trim()).length,
    photos: visits.reduce((sum, visit) => sum + photos(visit), 0),
    rated: visits.filter((visit) => visit.rating).length,
    ratingsUsed: new Set(visits.map((visit) => visit.rating).filter(Boolean)).size,
    fiveStars: visits.filter((visit) => visit.rating === 5).length,
    full: visits.filter((visit) => visit.rating && visit.note?.trim() && photos(visit)).length,
    wouldAgain: visits.filter((visit) => visit.wouldAgain === "yes").length,
    friends: new Set(friends).size,
    buddy: most(friends),
    added, favourites, priority,
    hatTrick: hat >= 3 ? 1 : 0,
    mirror: dated.some((visit) => { const digits = visit.date.slice(8) + visit.date.slice(5, 7) + visit.date.slice(0, 4); return digits === [...digits].reverse().join(""); }) ? 1 : 0,
    secretVersion: flags.version ? 1 : 0,
    secretTreasure: flags.treasure ? 1 : 0,
    treasures, trials,
    secretEgg: flags.egg ? 1 : 0,
  };
}

const ladder = (id: string, group: string, name: string, icon: string, metric: string, tiers: number[], hint: string, unit: string, rarity: Rarity = "common"): Badge => ({ id, group, name, icon, metric, tiers, hint, unit, rarity });
const flag = (id: string, group: string, name: string, icon: string, metric: string, hint: string, rarity: Rarity = "uncommon", secret = false): Badge => ({ id, group, name, icon, metric, tiers: [1], hint, unit: "", rarity, secret });

export const badgeGroups = ["Quests", "Food & drink", "Places", "Memories", "Friends", "Streaks & dates", "Collector", "Secret"];
export const badges: Badge[] = [
  flag("first", "Quests", "First quest", "🚩", "visits", "logging your first visit", "common"),
  ladder("quester", "Quests", "Side quester", "🧭", "visits", [5, 15, 30, 60, 120], "logging visits", "visits"),
  ladder("ideas", "Quests", "Idea finisher", "✅", "ideas", [5, 10, 25, 50, 100], "finishing different ideas", "ideas"),
  ladder("doer", "Quests", "Out and about", "🎟️", "activities", [3, 10, 25, 50, 100], "logging activities", "activities"),
  ladder("variety", "Quests", "Bit of everything", "🎨", "categories", [3, 6, 10], "trying different categories", "categories", "uncommon"),
  ladder("again", "Quests", "Regular", "🔁", "again", [2, 4, 8], "going back to the same idea", "visits to one idea", "uncommon"),
  ladder("foodie", "Food & drink", "Foodie", "🍽️", "food", [3, 10, 25, 50, 100], "logging food places", "food places"),
  ladder("fivestar", "Food & drink", "Five stars", "⭐", "fiveStars", [1, 5, 15, 30, 60], "giving a visit five out of five", "five-star visits", "uncommon"),
  ladder("wouldagain", "Food & drink", "Worth a return", "💚", "wouldAgain", [3, 10, 25], "saying you would go again", "visits"),
  ladder("areas", "Places", "Neighbourhood hopper", "🗺️", "areas", [3, 6, 12, 20, 35], "visiting different areas and towns", "areas"),
  ladder("weekend", "Places", "Weekender", "🌤️", "weekend", [5, 15, 30, 50, 100], "visits on a Saturday or Sunday", "weekend visits"),
  ladder("notes", "Memories", "Storyteller", "✍️", "notes", [1, 10, 25, 50, 100], "writing a note with a visit", "notes"),
  ladder("photos", "Memories", "Photographer", "📸", "photos", [1, 10, 25, 50, 100], "adding photos to visits", "photos"),
  ladder("full", "Memories", "Full memory", "💎", "full", [1, 10, 25, 50, 100], "logging a visit with a rating, a note and a photo", "full memories", "rare"),
  ladder("judge", "Memories", "Fair judge", "⚖️", "ratingsUsed", [3, 4, 5], "using different ratings", "different ratings", "uncommon"),
  ladder("crew", "Friends", "Quest crew", "👯", "friends", [3, 8, 15, 30, 60], "going out with different people", "people"),
  ladder("buddy", "Friends", "Partner in crime", "🤝", "buddy", [3, 5, 10, 25, 50], "going out with the same person", "visits together", "uncommon"),
  ladder("busy", "Streaks & dates", "Busy month", "📅", "busyMonth", [3, 5, 8], "visits in one month", "in one month", "uncommon"),
  ladder("streak", "Streaks & dates", "Month streak", "🔥", "monthStreak", [2, 3, 6, 9, 12], "logging a visit in months in a row", "months in a row", "rare"),
  ladder("year", "Streaks & dates", "Every month", "🗓️", "monthsInYear", [6, 9, 12], "visits in different months of one year", "months", "rare"),
  flag("seasons", "Streaks & dates", "All seasons", "🍂", "seasons", "logging a visit in every season", "rare"),
  flag("double", "Streaks & dates", "Double header", "✌️", "doubleDay", "logging two visits on one day"),
  ladder("adder", "Collector", "Idea collector", "💡", "added", [3, 10, 25, 50, 100], "adding your own ideas", "ideas added"),
  ladder("favourites", "Collector", "Soft spot", "❤️", "favourites", [3, 10, 25, 50], "marking favourites", "favourites"),
  ladder("priority", "Collector", "Do-soon list", "🚩", "priority", [1, 5, 10], "flagging ideas as priority", "priority ideas"),
  flag("hat", "Secret", "Hat trick", "🎩", "hatTrick", "three five-star visits in a row", "epic", true),
  flag("mirror", "Secret", "Mirror date", "🪞", "mirror", "a visit on a date that reads the same backwards", "epic", true),
  flag("tapper", "Secret", "Curious tapper", "👆", "secretVersion", "tapping where nobody taps", "rare", true),
  flag("treasure", "Secret", "Treasure hunter", "🏴‍☠️", "secretTreasure", "finding the X on the map", "epic", true),
  { ...ladder("digger", "Secret", "X marks the spot", "⛏️", "treasures", [5, 15, 30, 60, 100], "finding the X again and again", "times found", "uncommon"), secret: true },
  { ...ladder("trial", "Secret", "Trial and error", "🧪", "trials", [1, 3, 5, 10, 25], "losing a badge by deleting what earned it", "times", "uncommon"), secret: true },
  flag("egg", "Secret", "Egg finder", "🥚", "secretEgg", "finding the egg at Easter", "rare", true),
];

export type Earned = { badge: Badge; value: number; tier: number; next: number | null; progress: number; xp: number; hidden: boolean };

export function evaluate(badge: Badge, stats: Record<string, number>): Earned {
  const value = stats[badge.metric] || 0;
  const tier = badge.tiers.filter((step) => value >= step).length;
  const next = badge.tiers[tier] ?? null;
  const base = xpFor[badge.rarity];
  return { badge, value, tier, next, progress: next ? Math.min(1, value / next) : 1, xp: (base * tier * (tier + 1)) / 2, hidden: Boolean(badge.secret) && tier === 0 };
}

export const evaluateAll = (input: BadgeInput): Earned[] => { const stats = badgeStats(input); return badges.map((badge) => evaluate(badge, stats)); };

// Level L starts at 25·L·(L−1) points: 0, 50, 150, 300, 500…
const levelStart = (level: number) => 25 * level * (level - 1);
const titles: Array<[number, string]> = [[1, "Wanderer"], [4, "Explorer"], [7, "Pathfinder"], [11, "Trailblazer"], [16, "Adventurer"], [21, "Living legend"]];
export function levelOf(xp: number) {
  let level = 1;
  while (levelStart(level + 1) <= xp) level += 1;
  const from = levelStart(level), to = levelStart(level + 1);
  return { level, title: [...titles].reverse().find(([first]) => level >= first)![1], xp, from, to, progress: (xp - from) / (to - from) };
}

// The keys of what is earned now, one per badge and tier: "quester:2".
export const earnedKeys = (all: Earned[]) => all.flatMap((earned) => Array.from({ length: earned.tier }, (_, index) => `${earned.badge.id}:${index + 1}`));
// The three unfinished badges that are nearest, leaving out what has not been started and locked secrets.
export const closest = (all: Earned[]) => all.filter((earned) => earned.next && earned.value > 0 && !earned.hidden).sort((a, b) => b.progress - a.progress).slice(0, 3);
