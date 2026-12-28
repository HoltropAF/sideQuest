import { funPrefs, motionOn } from "./prefs";

const patterns = { tap: 8, success: [18, 40, 18], big: [25, 50, 25, 50, 60] } as const;

// A short buzz where the browser has one. Silent everywhere else.
export function buzz(kind: keyof typeof patterns = "tap") {
  const prefs = funPrefs();
  if (!prefs.haptics || !motionOn(prefs) || typeof navigator.vibrate !== "function") return;
  try { navigator.vibrate(patterns[kind] as number | number[]); } catch { /* not allowed here */ }
}
