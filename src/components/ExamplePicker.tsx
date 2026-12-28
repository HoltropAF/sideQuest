import { useMemo, useState } from "react";
import { demoIdeas } from "../data/demo";
import { itemLocations, withPlace } from "../data/places";
import { flip } from "../filters";
import { planImport } from "../importIdeas";
import { newId } from "../sync/engine";
import { type Item } from "../types";
import { Popup } from "./Popup";

// A copy that belongs to the person: its own id, so it can be changed, deleted and synced.
const ownCopy = (item: Item): Item => {
  const place = withPlace(item), exact = itemLocations(place).filter((spot) => spot.kind === "exact" || (place.locations?.length || 0) > 1);
  return { ...place, id: newId(), locations: exact, draft: false, syncPending: true };
};

// Tick the example ideas you like; they become your own.
export function ExamplePicker({ existing, add, onClose }: { existing: () => { items: Item[] }; add: (ideas: Item[]) => boolean; onClose: () => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState("");
  // What you have already is shown, but cannot be added twice.
  const fresh = useMemo(() => new Set(planImport(demoIdeas, existing().items).fresh.map((item) => item.id)), []);
  const everything = picked.length === fresh.size;
  const save = () => {
    if (add(demoIdeas.filter((item) => picked.includes(item.id)).map(ownCopy))) onClose();
    else setError("Couldn’t add them: this browser’s storage is full or blocked. Nothing was added.");
  };
  return (
    <Popup title="Example ideas" onClose={onClose} className="import-pop example-pop">
      <p>Tick what you like. They become your own ideas, so you can change or delete them.</p>
      {fresh.size > 0 && <button type="button" className="example-all" onClick={() => setPicked(everything ? [] : [...fresh])}>{everything ? "Untick all" : "Tick all"}</button>}
      <div className="import-list example-list">
        {(["activity", "food"] as const).map((kind) => (
          <section key={kind}>
            <h3>{kind === "food" ? "Food & drink" : "Activities"}</h3>
            {demoIdeas.filter((item) => item.kind === kind).map((item) => (
              <label key={item.id}>
                <input type="checkbox" checked={picked.includes(item.id)} disabled={!fresh.has(item.id)} onChange={() => setPicked(flip(picked, item.id))} />
                <span><b>{item.icon} {item.name}</b><small>{fresh.has(item.id) ? `${item.category} · ${item.area}` : "Already in your list"}</small></span>
              </label>
            ))}
          </section>
        ))}
      </div>
      {error && <p className="pop-error" role="alert">{error}</p>}
      <div className="pop-actions">
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="primary" disabled={!picked.length} onClick={save}>{picked.length ? `Add ${picked.length} ${picked.length === 1 ? "idea" : "ideas"}` : "Add"}</button>
      </div>
    </Popup>
  );
}
