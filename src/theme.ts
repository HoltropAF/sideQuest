import { read } from "./storage";

export type ThemeChoice = "light" | "dark" | "auto";
export type Accent = "forest" | "ocean" | "plum" | "clay" | "aurora-teal" | "aurora-dusk" | "aurora-emerald" | "solarized" | "treasure";
export const accentChoices: Array<[Accent, string]> = [["forest", "Forest"], ["ocean", "Ocean"], ["plum", "Plum"], ["clay", "Clay"], ["aurora-teal", "Aurora Teal"], ["aurora-dusk", "Aurora Dusk"], ["aurora-emerald", "Aurora Emerald"], ["solarized", "Solarized"], ["treasure", "Treasure"]];
// Treasure is a prize: it is offered only once the gold X on the map has been found.
export const lockedAccents: Accent[] = ["treasure"];

// The dark shade of each accent: the browser bar, and the swatch in Settings.
export const accentColours: Record<Accent, string> = { forest: "#173f2c", ocean: "#17333f", plum: "#3f173a", clay: "#3f2317", "aurora-teal": "#0f3d41", "aurora-dusk": "#22245a", "aurora-emerald": "#124b39", solarized: "#073642", treasure: "#4a3a10" };

// The dot in Settings; Solarized shows its two best known colours.
export const swatchOf = (accent: Accent) => (accent === "solarized" ? "linear-gradient(135deg,#002b36 50%,#b58900 50%)" : accentColours[accent]);

// An accent saved by an earlier build ("aurora") is the teal one.
export const knownAccent = (value: string): Accent => (value === "aurora" ? "aurora-teal" : accentChoices.some(([id]) => id === value) ? (value as Accent) : "forest");
const prefersDark = () => window.matchMedia("(prefers-color-scheme: dark)");

export function applyTheme(choice: ThemeChoice = read<ThemeChoice>("sq-theme", "light"), accent: Accent = knownAccent(read<string>("sq-accent", "forest"))) {
  const root = document.documentElement;
  const dark = choice === "dark" || (choice === "auto" && prefersDark().matches);
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.accent = accent;
  // The browser bar follows the page.
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? (accent === "solarized" ? "#002b36" : "#0d1210") : accentColours[accent] || accentColours.forest);
}

export function followDeviceTheme() {
  const query = prefersDark();
  const change = () => applyTheme();
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}
