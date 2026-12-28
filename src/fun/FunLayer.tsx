// The part of the app that plays: seasons, easter eggs and the little line of text.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { read, write } from "../storage";
import { SAY } from "./bus";
import { confetti, fireworks, snow } from "./particles";
import { motionOn } from "./prefs";
import { currentSeasons } from "./now";
import { ageToday, type Season } from "./seasons";
import { unlockSecret } from "./secret";

// Lines from the fun layer share the bottom stack with the other short messages.
function Toast({ children }: { children: ReactNode }) {
  const stack = document.getElementById("toast-stack");
  const toast = <div className="fun-toast" role="status">{children}</div>;
  return stack ? createPortal(toast, stack) : toast;
}

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const greetings: Partial<Record<Season, string>> = { kingsday: "Fijne Koningsdag!", sinterklaas: "Fijne Sinterklaasavond!", newyear: "Happy New Year!", birthday: "Happy birthday! 🎂" };

function seen(key: string) { return read<Record<string, number>>("sq-seen-season", {})[key]; }
function markSeen(key: string, year: number) { write({ "sq-seen-season": { ...read<Record<string, number>>("sq-seen-season", {}), [key]: year } }); }

export function FunLayer() {
  const [, tick] = useState(0);
  const [line, setLine] = useState<{ text: string; id: number } | null>(null);
  const [bat, setBat] = useState(0);
  const [eggFound, setEggFound] = useState(() => read<number>("sq-egg", 0));
  const year = new Date().getFullYear();

  const { active, preview } = currentSeasons();
  const key = active.join(" ");

  // Settings changed, or the device's motion setting did.
  useEffect(() => {
    const update = () => tick((n) => n + 1);
    window.addEventListener("sq-fun", update);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", update);
    return () => { window.removeEventListener("sq-fun", update); media.removeEventListener("change", update); };
  }, []);

  // The line of text.
  useEffect(() => {
    let id = 0, timer = 0;
    const show = (event: Event) => {
      window.clearTimeout(timer);
      setLine({ text: String((event as CustomEvent<string>).detail), id: ++id });
      timer = window.setTimeout(() => setLine(null), 2600);
    };
    window.addEventListener(SAY, show);
    return () => { window.removeEventListener(SAY, show); window.clearTimeout(timer); };
  }, []);

  // Seasons: a tag for the style sheet, snow, greetings and one-time bursts.
  useEffect(() => {
    document.documentElement.dataset.season = key;
    const stop = key.includes("snow") ? snow() : undefined;
    const once = window.setTimeout(() => {
      for (const season of key.split(" ") as Season[]) {
        const age = season === "birthday" ? ageToday(new Date(), read<string>("sq-birthday", ""), read<number | null>("sq-birth-year", null)) : null;
        const text = age ? `Happy birthday! 🎂 Here’s to ${age}.` : greetings[season];
        if (!text || (!preview && seen(season) === year)) continue;
        if (!preview) markSeen(season, year);
        window.dispatchEvent(new CustomEvent(SAY, { detail: text }));
        if (season === "newyear") fireworks();
        if (season === "birthday") confetti(true);
      }
    }, 900);
    return () => { stop?.(); window.clearTimeout(once); delete document.documentElement.dataset.season; };
  }, [key, preview, year]);

  // A bat now and then in Halloween week.
  useEffect(() => {
    if (!key.includes("halloween")) return;
    const first = window.setTimeout(() => setBat((n) => n + 1), 5000);
    const again = window.setInterval(() => setBat((n) => n + 1), 32000);
    return () => { window.clearTimeout(first); window.clearInterval(again); setBat(0); };
  }, [key]);

  // Easter eggs: the Konami code, five taps on the logo, seven on the version.
  const keys = useRef<string[]>([]);
  const taps = useRef({ logo: [] as number[], version: [] as number[] });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      keys.current = [...keys.current, event.key.length === 1 ? event.key.toLowerCase() : event.key].slice(-KONAMI.length);
      if (keys.current.join() !== KONAMI.join()) return;
      keys.current = [];
      confetti(true);
      unlockSecret("Konami! 30 extra lives, and a secret theme.");
    };
    const onTap = (event: MouseEvent) => {
      const target = event.target as Element;
      const count = (list: number[]) => { const now = Date.now(); list.push(now); while (list.length && now - list[0] > 2500) list.shift(); return list.length; };
      const logo = target.closest(".home-top");
      if (logo && count(taps.current.logo) >= 5) {
        taps.current.logo = [];
        const image = logo.querySelector(".brand-logo");
        // The logo turns once and its flag waves.
        image?.classList.remove("spin");
        void (image as HTMLElement | null)?.offsetWidth;
        if (motionOn()) image?.classList.add("spin");
        window.dispatchEvent(new CustomEvent(SAY, { detail: "Whee!" }));
      }
      if (target.closest(".version-line") && count(taps.current.version) >= 7) {
        taps.current.version = [];
        unlockSecret("Secret found! Aurora Teal is on. All three Aurora colours are under Look.");
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onTap);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("click", onTap); };
  }, []);

  const findEgg = () => {
    write({ "sq-egg": year });
    setEggFound(year);
    confetti();
    unlockSecret("You found the Easter egg! Prize: Aurora Teal. All three Aurora colours are under Look.");
  };

  return (
    <>
      {key.match(/halloween|kingsday|sinterklaas|valentine/) && <div className="season-tint" aria-hidden="true" />}
      {bat > 0 && <span className="season-bat" key={bat} aria-hidden="true" onAnimationEnd={() => setBat(0)}>🦇</span>}
      {active.includes("easter") && eggFound !== year && <button type="button" className="easter-egg" onClick={findEgg} aria-label="A hidden egg. Tap it to find the prize.">🥚</button>}
      {line && <Toast key={line.id}>{line.text}</Toast>}
    </>
  );
}
