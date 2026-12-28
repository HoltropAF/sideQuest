// The card at the top of Settings: your initials or the logo, your name and whether
// this device is signed in. The name is yours to set and stays on this device
// ("sq-profile-name"); nothing is sent anywhere.
import { useState } from "react";
import { read, write } from "../storage";
import { Logo } from "./Logo";
import { Popup } from "./Popup";

const initialsOf = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("");

export function ProfileCard({ signedIn, status, ok }: { signedIn: boolean; status: string; ok: boolean }) {
  const [name, setName] = useState(() => read<string>("sq-profile-name", ""));
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const save = (value: string) => {
    const next = value.trim().slice(0, 40);
    if (!write({ "sq-profile-name": next })) return;
    setName(next);
    setOpen(false);
  };
  return (
    <>
      <div className="profile-panel">
        {name ? <span className="profile-initials" aria-hidden="true">{initialsOf(name)}</span> : <Logo className="profile-logo" />}
        <button type="button" className="profile-name" onClick={() => { setTyped(name); setOpen(true); }} aria-haspopup="dialog">
          <strong>{name || "Add your name"}</strong>
          <small>{signedIn ? "Signed in" : "On this device"}</small>
        </button>
        <span className={ok ? "online" : ""}>{status}</span>
      </div>
      {open && (
        <Popup title="Your name" onClose={() => setOpen(false)}>
          <p>Shown on this card only. It stays on this device.</p>
          <form className="profile-form" onSubmit={(event) => { event.preventDefault(); save(typed); }}>
            <input value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} placeholder="Your name" aria-label="Your name" autoFocus />
            <div className="pop-actions">
              {name && <button type="button" onClick={() => save("")}>Remove</button>}
              <button type="button" onClick={() => setOpen(false)}>Cancel</button>
              <button type="submit" className="primary">Save</button>
            </div>
          </form>
        </Popup>
      )}
    </>
  );
}
