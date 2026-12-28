import { useEffect, useState } from "react";
import { read, write } from "../storage";
import { accentChoices, swatchOf, applyTheme, knownAccent, lockedAccents, type Accent, type ThemeChoice } from "../theme";
import { homeButtonChoices, setHomeButton, useHomeButton } from "../homeButton";
import { Icon } from "./Icon";
import { Fold, Segmented } from "./Choice";

import { StarCompass } from "./StarCompass";

export function AppearanceSettings() {
  const [theme, setTheme] = useState<ThemeChoice>(() => read("sq-theme", "light"));
  const [accent, setAccent] = useState<Accent>(() => knownAccent(read<string>("sq-accent", "forest")));
  const homeButton = useHomeButton();
  // The Easter egg can switch the accent while this page is open.
  useEffect(() => {
    const again = () => setAccent(knownAccent(read<string>("sq-accent", "forest")));
    window.addEventListener("sq-fun", again);
    return () => window.removeEventListener("sq-fun", again);
  }, []);
  return (
    <section className="settings-section">
      <h2>How it looks</h2>
      <div className="settings-choice theme-row"><span><b>Theme</b></span>
        <Segmented label="Theme" value={theme} onChange={(next) => { setTheme(next); write({ "sq-theme": next }); applyTheme(next, accent); }} options={[
          { value: "light", label: "Light", mark: <Icon name="sun" size={16} /> },
          { value: "dark", label: "Dark", mark: <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg> },
          { value: "auto", label: "Auto", mark: <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" /></svg> },
        ]} />
      </div>
      <Fold title="Accent colour" value={<><i className="swatch" style={{ background: swatchOf(accent) }} />{accentChoices.find(([id]) => id === accent)?.[1]}</>}>
        <p>Changes the colours of the whole app, the logo and the Home button.</p>
        <Segmented className="swatches" label="Accent colour" value={accent} onChange={(next) => { setAccent(next); write({ "sq-accent": next }); applyTheme(theme, next); }}
          options={accentChoices.filter(([value]) => !lockedAccents.includes(value) || value === accent || read<boolean>("sq-treasure", false)).map(([value, label]) => ({ value, label, mark: <i className="swatch" style={{ background: swatchOf(value) }} /> }))} />
      </Fold>
      <Fold title="Home button" value={homeButtonChoices.find(([id]) => id === homeButton)?.[1]}>
        <p>The round button in the middle of the bottom bar.</p>
        <Segmented className="home-buttons" label="Home button" value={homeButton} onChange={setHomeButton} options={homeButtonChoices.map(([value, label]) => ({
          value, label, mark: value !== "compass" ? <i className="home-preview star"><StarCompass size={30} trail={value === "trail"} /></i> : <i className="home-preview"><img src="/home-compass.png" alt="" /></i>,
        }))} />
      </Fold>
    </section>
  );
}
