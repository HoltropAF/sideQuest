import { useMemo, useState, useRef } from "react";
import { type AppModel } from "../useApp";
import { type Item } from "../types";
import { Icon } from "../components/Icon";
import { MapView } from "../components/MapView";
import { Logo } from "../components/Logo";
import { useExtras } from "../extras";
import { isVisit } from "../visits";
import { AddButton } from "../fun/AddButton";
import { rolled } from "../fun/dice";
import { homePlace } from "../homePlace";
import { fit, rankIdeas } from "../suggest";
import { buzz } from "../fun/haptics";
import { applyTheme } from "../theme";
import { confetti } from "../fun/particles";
import { digUp, treasureHides } from "../fun/treasure";
import { say } from "../fun/bus";
import "../home.css";

// How much of the map's height the search covers at the top and the card at the
// bottom, so pins stay in the part that is free.
const TOP = 186, BOTTOM = 168;

// Home is the map, edge to edge. A card at the top holds the name, the question, the
// weather, the search and the legend. At the bottom, on a light fade: one idea and
// three buttons, the dice, Let's do this and the plus. The page never scrolls; the
// map can be moved.
export function Home({ app }: { app: AppModel }) {
  const { all, here, loggedVisits, lookAt, saved, setSelected, tab, weather, weatherPlace } = app;
  const { isPriority } = useExtras();
  const start = useMemo(() => Math.random(), []);
  // The ideas shown so far, the last one on screen. Empty until the dice is used, so the
  // first idea can still change when the weather and your place come in.
  const [shownIds, setShownIds] = useState<string[]>([]);
  // Whether an X lies on the map is decided again for each idea, and each time you come back.
  const luck = useRef({ idea: "", roll: 1, side: 0 });
  const [, setFinds] = useState(0);
  if (tab !== "home") { luck.current.idea = ""; return null; }

  const visits = app.visits.filter(isVisit);
  const doneIds = new Set(visits.map((visit) => visit.itemId));
  const places = all.filter((item) => item.recommended !== false);
  const open = places.filter((item) => !doneIds.has(item.id));
  // Ideas you flagged come first; then what fits the weather, the distance and the time.
  const moment = { weather, here, now: new Date() };
  const ranked = rankIdeas(open, isPriority, moment, start);
  const item: Item | undefined = open.find((idea) => idea.id === shownIds.at(-1)) || ranked[0];
  const another = () => {
    if (!item) return;
    const seen = shownIds.length ? shownIds : [item.id];
    const next = ranked.find((idea) => !seen.includes(idea.id));
    // Everything has been shown: start over, but not with the one on screen.
    setShownIds(next ? [...seen, next.id] : [(ranked.find((idea) => idea.id !== item.id) || item).id]);
  };
  const why = item ? [...(isPriority(item.id) ? ["On your do-soon list"] : []), ...fit(item, moment).reasons].slice(0, 2).join(" · ") : "";
  // Finishing the idea you chose here is celebrated like a dice pick.
  // A secret: after ten logged visits a gold X waits on the map. Finding it unlocks a colour,
  // and from then on it turns up again now and then, somewhere around the pin.
  if (item && luck.current.idea !== item.id) luck.current = { idea: item.id, roll: Math.random(), side: Math.random() };
  const hidden = treasureHides(loggedVisits.length, luck.current.roll);
  const dig = () => {
    const find = digUp();
    if (!find) return;
    luck.current.roll = 1;
    setFinds(find.count);
    if (find.first) applyTheme();
    confetti(true);
    window.dispatchEvent(new Event("sq-fun"));
    say(find.first ? "X marks the spot! You found the Treasure colour. It is under Look."
      : `X marks the spot! That is ${find.count} now.${find.last ? " No more digging today." : ""}`);
  };
  const choose = (idea: Item) => { rolled(idea.id); setSelected(idea); };

  const header = (
    <header className="home-top">
      <Logo />
      <div className="home-top-text"><small>SideQuest</small><h1>What shall we do?</h1></div>
      <p className="home-weather" title={weather ? `${weather.label}${weatherPlace ? ` in ${weatherPlace}` : ""}` : "Weather unavailable"}>
        {weather ? <span><b><Icon name={weather.icon} size={15} />{weather.temperature}°</b>{weatherPlace && <small>{weatherPlace}</small>}</span> : <Icon name="cloud" size={15} />}
      </p>
    </header>
  );
  const suggestion = (
    <div className="home-suggest">
      {!item ? <p className="home-pick-empty">Add an idea and it shows up here.</p> : (
        <button key={item.id} type="button" className="home-pick-main" onClick={() => choose(item)} aria-label={`Open ${item.name}`}>
          <span><strong>{item.name}</strong><small>{why || [item.category, item.area].filter(Boolean).join(" · ")}</small></span>
        </button>
      )}
      <div className="home-actions">
        <button type="button" className="home-another" aria-label="Another idea" title="Another idea" disabled={!item} onClick={() => { buzz("tap"); another(); }}><span key={item?.id} className="home-die" aria-hidden="true">🎲</span></button>
        <button type="button" className="home-go" disabled={!item} onClick={() => item && choose(item)}>Let’s do this</button>
        <AddButton app={app} />
      </div>
    </div>
  );

  return (
    <section className="home-page">
      <MapView items={places} favoriteItemIds={saved} loggedItemIds={loggedVisits.map((visit) => visit.itemId)} open={setSelected} focus={item}
        top={TOP} bottom={BOTTOM} header={header} footer={suggestion} onLook={lookAt} start={here} home={homePlace()}
        wears={weather?.icon === "rain" ? "☂️" : weather?.icon === "sun" ? "🕶️" : ""}
        treasure={hidden ? dig : undefined} treasureSide={luck.current.side} />
    </section>
  );
}
