// Which Home button the bottom bar shows: the painted compass, the drawn star compass
// that SetTracker has, or that star in three trail colours that go with the accent. Kept on this device ("sq-home-button").
import { useSyncExternalStore } from "react";
import { read, write } from "./storage";

type HomeButton = "compass" | "star" | "trail";
export const homeButtonChoices: Array<[HomeButton, string]> = [["compass", "Compass"], ["star", "Star"], ["trail", "Trail"]];

const listeners = new Set<() => void>();
const current = (): HomeButton => {
  const stored = read<string>("sq-home-button", "compass");
  return stored === "star" || stored === "trail" ? stored : "compass";
};

export function setHomeButton(value: HomeButton) {
  if (!write({ "sq-home-button": value })) return;
  listeners.forEach((listener) => listener());
}

export const useHomeButton = () =>
  useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, current);
