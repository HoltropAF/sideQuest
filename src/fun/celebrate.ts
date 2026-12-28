import { read, write } from "../storage";
import { say } from "./bus";
import { finished } from "./dice";
import { buzz } from "./haptics";
import { reached, textFor, type Logged } from "./milestones";
import { confetti, hearts } from "./particles";
import { currentSeasons } from "./now";
import { funPrefs } from "./prefs";
import { pick, loggedLines } from "./phrases";

// After a visit is saved: a buzz, then confetti for a first, a milestone or a finished dice roll.
// Each milestone is remembered, so it is only ever shown once. Editing a log is quiet.
export function celebrateLog(before: Logged[], after: Logged[], itemId: string, isNew: boolean) {
  buzz("success");
  if (!isNew) return;
  const done = read<string[]>("sq-celebrated", []);
  const keys = reached(before, after, done, new Date());
  if (keys.length) write({ "sq-celebrated": [...done, ...keys] });
  const dice = finished(itemId);
  if (!funPrefs().celebrations) return;
  if (keys.length || dice) {
    buzz("big");
    confetti(true);
    say(dice && !keys.length ? "Quest complete! The dice chose well." : textFor(keys[0]));
  } else if (currentSeasons().active.includes("valentine")) {
    hearts();
    say(pick(loggedLines, after.length));
  }
}
