// Small friendly lines. A line is picked by a number, so it can be tested and never repeats at random.
export const loadingLines = ["Loading your SideQuests…", "Polishing the compass…", "Asking the map nicely…", "Looking for good ideas…"];
export const loggedLines = ["Visit logged. Nice one.", "Visit logged. Another quest done.", "Visit logged. Memory saved."];

export const pick = (lines: string[], n: number) => lines[Math.abs(Math.trunc(n)) % lines.length];

// Empty states, in the voice of the app: a few ways to say each, one chosen per start.
export type EmptyKey = "nothingYet" | "nothingMatches" | "noFavourites" | "nothingDone" | "noPriority" | "logEmpty" | "logNoMatch";
export const emptyLines: Record<EmptyKey, Array<[string, string]>> = {
  nothingYet: [
    ["Nothing here yet", "Add your first one with the plus, or start with a few examples."],
    ["A blank map", "The plus adds your own. The examples get you going."],
    ["Your first quest starts here", "Add something you want to do, or pick from the examples."],
  ],
  nothingMatches: [
    ["No side quests match", "Try a shorter word or fewer filters."],
    ["This quest line is empty", "Nothing fits yet. Loosen a filter and look again."],
    ["The trail goes cold here", "Try another word, or clear the filters."],
  ],
  noFavourites: [
    ["No favourites yet", "Tap the heart on an idea to keep it close."],
    ["Your party is still empty", "Ideas you heart will gather here."],
    ["The favourites shelf is bare", "Heart an idea and it moves in."],
  ],
  nothingDone: [
    ["No quests completed yet", "Log a visit and it lands here."],
    ["Nothing ticked off yet", "Your first adventure is waiting."],
    ["The quest log is blank", "Do something fun, then log it."],
  ],
  noPriority: [
    ["No priority quests", "Flag an idea you really want to do soon."],
    ["Nothing urgent on the board", "Flag the ideas that cannot wait."],
    ["Your next big quest goes here", "Open an idea and tap the flag."],
  ],
  logEmpty: [
    ["Your quest log is empty", "Open an idea and choose Log visit."],
    ["No adventures logged yet", "The first page of the journal is waiting."],
    ["A fresh page in the journal", "Log a visit and the story begins."],
  ],
  logNoMatch: [
    ["This quest line is empty", "No memory fits. Try another word or filter."],
    ["No memories match", "Try fewer filters, or a different word."],
    ["Nothing in the journal like that", "Clear a filter and look again."],
  ],
};
// One choice per start, so the words do not change while a screen is open.
const seed = Math.floor(Math.random() * 1000);
export const emptyText = (key: EmptyKey): [string, string] => pick(emptyLines[key] as unknown as string[], seed) as unknown as [string, string];
