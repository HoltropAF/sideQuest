// Draws the big moments over the app for a few seconds. They never take a tap away.
import { useEffect, useRef, useState } from "react";
import { type AppModel } from "../useApp";
import { MapThumb, hasPlace } from "./MapThumb";
import { Scene } from "./Scene";
import { useExtras } from "../extras";
import { confetti } from "../fun/particles";
import { funPrefs, motionOn } from "../fun/prefs";
import { MOMENT, type Moment } from "../fun/moments";
import "../moments.css";

export function Moments({ app }: { app: AppModel }) {
  const { cover } = useExtras();
  const [now, setNow] = useState<(Moment & { id: number }) | null>(null);
  const waiting = useRef<Moment[]>([]);
  const busy = useRef(false);
  useEffect(() => {
    let id = 0, timer = 0;
    const next = () => {
      const moment = waiting.current.shift();
      busy.current = Boolean(moment);
      setNow(moment ? { ...moment, id: ++id } : null);
      if (!moment) return;
      if (moment.kind === "level") confetti(true);
      timer = window.setTimeout(next, moment.kind === "level" ? 3400 : 2100);
    };
    const show = (event: Event) => {
      if (!funPrefs().celebrations || !motionOn()) return;
      waiting.current.push((event as CustomEvent<Moment>).detail);
      if (!busy.current) next();
    };
    window.addEventListener(MOMENT, show);
    return () => { window.removeEventListener(MOMENT, show); window.clearTimeout(timer); };
  }, []);
  if (!now) return null;
  if (now.kind === "level") return (
    <div className="moment level-up" key={now.id} aria-hidden="true">
      <div className="level-up-ring"><span><small>Level</small><b>{now.level}</b></span></div>
      <strong>{now.title}</strong><p>You reached a new level</p>
    </div>
  );
  const item = app.findItem(now.itemId);
  if (!item) return null;
  const picture = cover(item.id) || item.photo;
  return (
    <div className="moment stamp-card" key={now.id} aria-hidden="true">
      <div className="stamp-picture" style={picture ? { backgroundImage: `url(${picture})` } : undefined}>
        {!picture && (hasPlace(item) ? <MapThumb item={item} width={260} height={170} /> : <Scene item={item} wide />)}
        <i className="stamp">Done<small>{now.date ? new Date(`${now.date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "SideQuest"}</small></i>
      </div>
      <strong>{item.name}</strong>
    </div>
  );
}
