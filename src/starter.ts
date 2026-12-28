// Who this copy of the app is for. A new person starts with nothing and sees the welcome
// screen; the Amsterdam list that ships with the app is only shown when `sq-starter` is
// on: for installs from before 0.7.0 (they always had it) or that switched it on. The demo
// and new people get the shorter list in data/demo.ts.
import { useSyncExternalStore } from "react";
import { activities, food } from "./data/builtIn";
import { demoIdeas } from "./data/demo";
import { demoVisits } from "./demoVisits";
import { read, write } from "./storage";
import { type Item } from "./types";

// Decided once, before anything else writes: an install that already holds data keeps
// the list and skips the welcome.
if (localStorage.getItem("sq-starter") === null) {
  const existing = Object.keys(localStorage).some((key) => key.startsWith("sq-") && key !== "sq-wiped");
  write({ "sq-starter": existing, "sq-welcomed": existing });
}

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const changed = () => listeners.forEach((listener) => listener());

const starterOn = () => read<boolean>("sq-starter", false);
const welcomed = () => read<boolean>("sq-welcomed", false);
export const inDemo = () => read<boolean>("sq-demo", false);
export const useStarter = () => useSyncExternalStore(subscribe, starterOn);
export const useWelcomed = () => useSyncExternalStore(subscribe, welcomed);
export const setStarter = (on: boolean) => { write({ "sq-starter": on }); changed(); };
export const setWelcomed = () => { write({ "sq-welcomed": true }); changed(); };

// The demo: the example ideas with three invented visits, on this device only.
export function startDemo() {
  write({ "sq-demo": true, "sq-demo-list": 2, "sq-starter": true, "sq-welcomed": true, "sq-visits": demoVisits(new Date()), "sq-saved": ["food-14", "demo-efteling", "demo-strawberry"], "sq-priority": ["demo-domunder"] });
  window.location.reload();
}
// What the app ships with and shows now: nothing for a new person, the examples in the demo,
// and the older Amsterdam list for installs that use it (a demo from before 1.2.0 too).
export const shippedIdeas = (starter: boolean): Item[] => !starter ? [] : inDemo() && read<number>("sq-demo-list", 1) === 2 ? demoIdeas : [...activities, ...food];
