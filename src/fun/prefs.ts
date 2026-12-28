// What the person chose under Settings > Look > Fun & motion. Everything plays
// by default, and nothing plays under Reduce motion.
import { read, write } from "../storage";

export type FunPrefs = {
  animations: boolean;
  haptics: boolean;
  celebrations: boolean;
  seasonal: boolean;
  // "device" follows the device setting; "always" reduces motion in this app only.
  reduce: "device" | "always";
  goal: number;
};

const funDefaults: FunPrefs = { animations: true, haptics: true, celebrations: true, seasonal: true, reduce: "device", goal: 5 };
const goalChoices = [3, 5, 8, 10, 15];
const KEY = "sq-fun";

export function funPrefs(): FunPrefs {
  const stored = read<Partial<FunPrefs>>(KEY, {});
  const own = typeof stored === "object" && stored ? stored : {};
  return {
    animations: own.animations !== false,
    haptics: own.haptics !== false,
    celebrations: own.celebrations !== false,
    seasonal: own.seasonal !== false,
    reduce: own.reduce === "always" ? "always" : "device",
    goal: goalChoices.includes(Number(own.goal)) ? Number(own.goal) : funDefaults.goal,
  };
}

const deviceReducesMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// True when movement may play at all.
export function motionOn(prefs: FunPrefs = funPrefs()) {
  return prefs.animations && prefs.reduce !== "always" && !deviceReducesMotion();
}

// Lets the style sheet switch movement off too (data-motion="reduced").
export function applyMotion() {
  document.documentElement.dataset.motion = motionOn() ? "on" : "reduced";
}

export function setFunPrefs(next: FunPrefs) {
  write({ [KEY]: next });
  applyMotion();
  window.dispatchEvent(new Event("sq-fun"));
}

export function followMotion() {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", applyMotion);
  return () => query.removeEventListener("change", applyMotion);
}
