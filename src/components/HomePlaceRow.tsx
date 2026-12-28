import { useState } from "react";
import { findAddresses } from "../data/places";
import { say } from "../fun/bus";
import { homePlace } from "../homePlace";
import { write } from "../storage";
import { type ItemLocation } from "../types";
import { MapThumb } from "./MapThumb";
import { Popup } from "./Popup";

// A row on Profile: your home address or just your city, for ideas you do at home.
// The text is looked up once; then you see on a map what was found and say whether it is right.
const inTown = ({ label, city }: ItemLocation) => !city || city === "Other" || label.toLowerCase().includes(city.toLowerCase()) ? label : `${label}, ${city}`;

export function HomePlaceRow() {
  const [place, setPlace] = useState(homePlace);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<ItemLocation[]>([]);
  const [pick, setPick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const show = () => { setTyped(place?.label || ""); setError(""); setFound([]); setOpen(true); };
  const look = async () => {
    const value = typed.trim();
    if (!value) { setError("Type an address or a city."); return; }
    setBusy(true);
    setError("");
    try {
      const places = await findAddresses(value, 4);
      if (!places.length) { setError("Not found. Check the spelling, add the city, or type only the city."); return; }
      setPick(0);
      setFound(places.map((match) => ({ ...match, label: value })));
    } catch {
      setError("The address could not be looked up. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (!write({ "sq-home-place": found[pick] })) return;
    setPlace(found[pick]);
    setOpen(false);
    say("Home saved");
  };
  const remove = () => {
    if (!write({ "sq-home-place": null })) return;
    setPlace(null);
    setOpen(false);
    say("Home removed");
  };
  return (
    <>
      <button type="button" className="settings-row" onClick={show} aria-haspopup="dialog"><span><b>Home</b><small>{place ? inTown(place) : "Not set"} · optional, stays on this device</small></span><strong>›</strong></button>
      {open && found.length > 0 && (
        <Popup title="Is this your home?" onClose={() => setOpen(false)}>
          <span className="home-found-map"><MapThumb key={pick} item={{ id: "home", kind: "activity", name: "Home", category: "", area: "", note: "", icon: "", locations: [found[pick]] }} width={344} height={150} credit /></span>
          {found.length === 1 ? <p className="home-found">{found[0].kind === "city" ? found[0].city : found[0].address}</p> : (
            <div className="home-found-list" role="radiogroup" aria-label="Places found">
              {found.map((match, index) => <button key={match.address} type="button" role="radio" aria-checked={index === pick} onClick={() => setPick(index)}>{match.address}</button>)}
            </div>
          )}
          <div className="pop-actions">
            <button type="button" onClick={() => setFound([])}>Change</button>
            <button type="button" className="primary" onClick={save}>Yes, save</button>
          </div>
        </Popup>
      )}
      {open && !found.length && (
        <Popup title="🏠 Home" onClose={() => setOpen(false)}>
          <p>For ideas you do at home: the map on Home then goes to your place. A city is enough.</p>
          <form className="profile-form" onSubmit={(event) => { event.preventDefault(); void look(); }}>
            <input value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={160} placeholder="Address or city" aria-label="Address or city" autoComplete="street-address" autoFocus />
            {error && <p className="pop-error" role="alert">{error}</p>}
            <div className="pop-actions">
              {place && <button type="button" onClick={remove}>Remove</button>}
              <button type="button" onClick={() => setOpen(false)}>Cancel</button>
              <button type="submit" className="primary" disabled={busy}>{busy ? "Looking…" : "Find"}</button>
            </div>
          </form>
          <p>It is not synced and not in a backup. OpenStreetMap gets the text once, to find it, and its map shows the area.</p>
        </Popup>
      )}
    </>
  );
}
