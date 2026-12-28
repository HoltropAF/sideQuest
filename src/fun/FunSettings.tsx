import { useState } from "react";
import { read } from "../storage";
import { buzz } from "./haptics";
import { funPrefs, setFunPrefs, type FunPrefs } from "./prefs";
import { seasonNames, seasons, type Season } from "./seasons";
import { say } from "./bus";
import { Fold, Switch } from "../components/Choice";

const switches: Array<[keyof Pick<FunPrefs, "animations" | "haptics" | "celebrations" | "seasonal">, string, string]> = [
  ["animations", "Animations", "Small movements as things appear and close."],
  ["haptics", "Haptics", "A short buzz on a phone that supports it."],
  ["celebrations", "Celebrations", "Confetti for first visits and milestones."],
  ["seasonal", "Seasonal touches", "Snow in winter, hearts, bats and more on their days."],
];

export function FunSettings() {
  const [prefs, setPrefs] = useState<FunPrefs>(funPrefs);
  const [secret] = useState(() => read<boolean>("sq-secret", false));
  const on = switches.filter(([key]) => prefs[key]).length;
  const change = (patch: Partial<FunPrefs>) => { const next = { ...prefs, ...patch }; setPrefs(next); setFunPrefs(next); };
  return (
    <section className="settings-section fun-settings">
      <Fold title="Fun & motion" value={prefs.reduce === "always" ? "Movement off" : `${on} of ${switches.length} on`}>
        <p>Small touches that make the app feel alive. All of them are optional.</p>
      <div className="settings-choice settings-switch"><span><b>Reduce motion</b><small>{prefs.reduce === "always" ? "Movement is off in SideQuest." : "Off here: follows your device’s setting."}</small></span>
        <Switch label="Reduce motion" checked={prefs.reduce === "always"} onChange={(on) => change({ reduce: on ? "always" : "device" })} />
      </div>
      {switches.map(([key, label, help]) => (
        <div className="settings-choice settings-switch" key={key}><span><b>{label}</b><small>{help}</small></span>
          <Switch label={label} checked={prefs[key]} onChange={(on) => { change({ [key]: on }); if (key === "haptics" && on) buzz("tap"); }} />
        </div>
      ))}
      {secret && (
        <label className="settings-choice"><span><b>Preview a season</b><small>Shows it until you close the app.</small></span>
          <select defaultValue="" onChange={(event) => { const season = event.target.value as Season; if (season) { sessionStorage.setItem("sq-preview", season); say(`Previewing ${seasonNames[season]}. Reopen the app to stop.`); window.dispatchEvent(new Event("sq-fun")); } }}>
            <option value="">Choose…</option>
            {seasons.map((season) => <option value={season} key={season}>{seasonNames[season]}</option>)}
          </select>
        </label>
      )}
      </Fold>
    </section>
  );
}
