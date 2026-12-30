// The Badges half of Memories: your level, what is nearest, and every badge by group.
import { treasureCount } from "../fun/treasure";
import { lostBadges, lostOne, trialCount } from "../fun/trials";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { showMoment } from "../fun/moments";
import { type AppModel } from "../useApp";
import { badgeGroups, closest, earnedKeys, evaluateAll, levelOf, tierColours, tierNames, type BadgeInput, type Earned } from "../badges";
import { Popup } from "../components/Popup";
import { priorityIds, useExtras } from "../extras";
import { read, write } from "../storage";
import { confetti } from "../fun/particles";
import { say } from "../fun/bus";
import { buzz } from "../fun/haptics";
import "../badges.css";

const CELEBRATED = "sq-badges-celebrated";

function useBadges(app: AppModel): Earned[] {
  useExtras();
  const priority = priorityIds().length;
  const trials = trialCount();
  const { custom, findItem, loggedVisits, saved } = app;
  return useMemo(() => {
    const input: BadgeInput = {
      visits: loggedVisits, item: (id) => findItem(id),
      added: custom.filter((item) => !item.draft).length, favourites: saved.length, priority,
      treasures: treasureCount(), trials,
      flags: { version: read<boolean>("sq-secret", false), treasure: read<boolean>("sq-treasure", false), egg: read<number>("sq-egg", 0) > 0 },
    };
    return evaluateAll(input);
    // The lists are new on every render; their sizes and the visits say when to work it out again.
  }, [loggedVisits.length, JSON.stringify(loggedVisits.map((visit) => [visit.id, visit.date, visit.rating, visit.note, visit.companions, visit.photos?.length])), custom.length, saved.length, priority, trials]);
}

// Watches for a badge or a tier that is new and celebrates it once. The first time on
// a device it only says how many were already earned.
export function BadgeWatcher({ app }: { app: AppModel }) {
  const all = useBadges(app);
  const keys = earnedKeys(all).join(",");
  // Deleting hides something at once, and is final a few seconds later. If a badge is gone by then, that counts.
  const waiting = Boolean(app.deleting.pending);
  const steady = useRef<{ keys: string[]; waited: boolean }>({ keys: [], waited: false });
  const [, again] = useState(0);
  useEffect(() => {
    if (waiting) { steady.current.waited = true; return; }
    const now = keys ? keys.split(",") : [];
    const lost = steady.current.waited && lostBadges(steady.current.keys, now);
    steady.current = { keys: now, waited: false };
    if (lost && !read<boolean>("sq-demo", false)) { lostOne(); again((count) => count + 1); }
  }, [waiting, keys]);
  const { level, title } = levelOf(all.reduce((sum, earned) => sum + earned.xp, 0));
  // A level is new once: the highest one seen is kept, so losing a visit and logging it again is quiet.
  useEffect(() => {
    const seen = read<number>("sq-level", 0);
    if (level <= seen) return;
    write({ "sq-level": level });
    if (!seen) return;
    // A moment later, so it also shows when the app has only just opened.
    window.setTimeout(() => showMoment({ kind: "level", level, title }), 400);
  }, [level, title]);
  useEffect(() => {
    const now = keys ? keys.split(",") : [];
    const seen = read<string[] | null>(CELEBRATED, null);
    if (seen === null) {
      write({ [CELEBRATED]: now });
      const count = all.filter((earned) => earned.tier > 0).length;
      if (count) say(`You already earned ${count === 1 ? "1 badge" : `${count} badges`}. See them under Memories.`);
      return;
    }
    const unseen = now.filter((key) => !seen.includes(key));
    if (!unseen.length) return;
    write({ [CELEBRATED]: [...new Set([...seen, ...now])] });
    // The very first visit already has its own line, so that badge arrives quietly.
    const fresh = unseen.filter((key) => key !== "first:1");
    if (!fresh.length) return;
    if (fresh.length === 1) {
      const [id, tier] = fresh[0].split(":");
      const earned = all.find((entry) => entry.badge.id === id);
      confetti();
      buzz("tap");
      say(`Badge unlocked: ${earned?.badge.name || "a badge"}${earned && earned.badge.tiers.length > 1 ? ` (${tierNames[Number(tier) - 1]})` : ""}`);
    } else say(`${new Set(fresh.map((key) => key.split(":")[0])).size} new badges. See them under Memories.`);
  }, [keys]);
  return null;
}

const rim = (earned: Earned) => (earned.tier === 0 ? "var(--bd-cfd8cd)" : earned.badge.tiers.length === 1 ? "var(--bd-173f2c)" : tierColours[earned.tier - 1]);
const status = (earned: Earned) =>
  earned.hidden ? "Secret" : earned.tier === 0 ? (earned.value > 0 && earned.next ? `${earned.value} of ${earned.next}` : "Locked") : earned.badge.tiers.length === 1 ? "Earned" : tierNames[earned.tier - 1];

function Medal({ earned, size = 52 }: { earned: Earned; size?: number }) {
  return <span className={`medal ${earned.tier ? "earned" : "locked"}`} style={{ width: size, height: size, borderColor: rim(earned), fontSize: size * 0.46 }} aria-hidden="true">{earned.hidden ? "?" : earned.badge.icon}</span>;
}

export function Badges({ app }: { app: AppModel }) {
  const all = useBadges(app);
  const [open, setOpen] = useState<Earned | null>(null);
  const xp = all.reduce((sum, earned) => sum + earned.xp, 0);
  const level = levelOf(xp);
  const got = all.filter((earned) => earned.tier > 0).length;
  const near = closest(all);
  return (
    <div className="badges">
      <section className="level-card">
        <div className="level-ring" style={{ "--to": `${level.progress * 360}deg` } as CSSProperties}>
          <span><small>Level</small><b>{level.level}</b></span>
        </div>
        <div className="level-text">
          <strong>{level.title}</strong>
          <small>{got} of {all.length} badges</small>
          <div className="bar" role="progressbar" aria-label="Points to the next level" aria-valuemin={level.from} aria-valuemax={level.to} aria-valuenow={xp}><i style={{ width: `${level.progress * 100}%` }} /></div>
          <small>{xp - level.from} of {level.to - level.from} points to level {level.level + 1}</small>
        </div>
      </section>

      {near.length > 0 && (
        <section className="near">
          <h2>Closest to unlocking</h2>
          {near.map((earned) => (
            <button type="button" className="near-row" key={earned.badge.id} onClick={() => setOpen(earned)}>
              <Medal earned={earned} size={40} />
              <span><b>{earned.badge.name}</b><div className="bar"><i style={{ width: `${earned.progress * 100}%` }} /></div><small>{earned.value} of {earned.next} {earned.badge.unit}</small></span>
            </button>
          ))}
        </section>
      )}

      {badgeGroups.map((group) => {
        const list = all.filter((earned) => earned.badge.group === group);
        return (
          <section key={group}>
            <h2>{group} <small>{list.filter((earned) => earned.tier > 0).length} of {list.length}</small></h2>
            <div className="badge-grid">
              {list.map((earned) => (
                <button type="button" className={`badge-tile ${earned.tier ? "earned" : "locked"}`} key={earned.badge.id} onClick={() => setOpen(earned)} aria-haspopup="dialog">
                  <Medal earned={earned} />
                  <b>{earned.hidden ? "???" : earned.badge.name}</b>
                  <small>{status(earned)}</small>
                </button>
              ))}
            </div>
          </section>
        );
      })}

      {open && (
        <Popup title={open.hidden ? "Hidden badge" : open.badge.name} onClose={() => setOpen(null)} className="badge-pop">
          <Medal earned={open} size={72} />
          <p className="badge-kind">{open.badge.rarity[0].toUpperCase() + open.badge.rarity.slice(1)} · {open.badge.group}</p>
          <p>{open.hidden ? "Keep using the app and it may show up on its own." : `Earn it by ${open.badge.hint}.`}</p>
          {!open.hidden && open.badge.tiers.length > 1 && (
            <ul className="tiers">
              {open.badge.tiers.map((step, index) => <li key={step} className={open.tier > index ? "done" : ""}><i style={{ background: tierColours[index] }} />{tierNames[index]}<span>{step} {open.badge.unit}</span><b>{open.tier > index ? "✓" : "○"}</b></li>)}
            </ul>
          )}
          {!open.hidden && open.next && <><div className="bar"><i style={{ width: `${open.progress * 100}%` }} /></div><p className="badge-kind">{open.value} of {open.next} {open.badge.unit}</p></>}
          {open.xp > 0 && <p className="badge-kind">{open.xp} points earned</p>}
          <div className="pop-actions"><button type="button" onClick={() => setOpen(null)}>Close</button></div>
        </Popup>
      )}
    </div>
  );
}
