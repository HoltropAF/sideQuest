import { read } from "../storage";
import { funPrefs, motionOn } from "./prefs";
import { activeSeasons, previewSeason, type Season } from "./seasons";

// The seasons playing right now: none when they are off or motion is reduced.
export function currentSeasons(): { active: Season[]; preview: Season | null } {
  const prefs = funPrefs();
  if (!prefs.seasonal || !motionOn(prefs)) return { active: [], preview: null };
  const preview = (sessionStorage.getItem("sq-preview") as Season | null) ?? previewSeason(window.location.search);
  return { active: preview ? [preview] : activeSeasons(new Date(), read<string>("sq-birthday", "")), preview };
}
