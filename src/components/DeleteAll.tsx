import { read } from "../storage";
import { useState } from "react";
import type { StoredVisit } from "../visits";
import { wipeDevice } from "../wipe";
import { Dialog } from "./Dialog";

type Props = {
  visits: StoredVisit[];
  ideas: number;
  favourites: number;
  waiting: number;
  busy: boolean;
  backup: () => Promise<void>;
};

export function DeleteAll({ visits, ideas, favourites, waiting, busy, backup }: Props) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [typed, setTyped] = useState("");
  const [working, setWorking] = useState(false);
  const photos = visits.reduce((total, visit) => total + (visit.photos?.length || 0), 0);
  const rated = visits.filter((visit) => visit.rating).length;
  const full = read<{ off?: boolean } | null>("sq-visit-sync", null)?.off === false;
  const notes = visits.filter((visit) => visit.privateNote).length;
  const close = () => { setOpen(false); setSaved(false); setTyped(""); };

  return (
    <section className="settings-section">
      <h2>Delete all data</h2>
      <p className="settings-storage-note">Removes everything SideQuest keeps on this device and signs this app out. Nothing in Supabase is deleted.</p>
      <button type="button" className="delete-visit" onClick={() => setOpen(true)}>Delete all data on this device</button>
      {open && (
        <div className="backdrop full-backdrop">
          <Dialog className="full-page delete-page" onClose={close} aria-label="Delete all data on this device">
            <button type="button" className="page-back" onClick={close} aria-label="Back to settings">←</button>
            <span className="eyebrow">DELETE ALL DATA</span>
            <h1>Delete from this device?</h1>
            <p>This removes:</p>
            <ul>
              <li><b>{visits.length}</b> visits, with <b>{rated}</b> ratings and <b>{notes}</b> private notes</li>
              <li><b>{photos}</b> photos</li>
              <li><b>{ideas}</b> ideas and drafts held on this device</li>
              <li><b>{favourites}</b> favourites, your priority marks, cover pictures and settings</li>
            </ul>
            {waiting > 0 && <div className="warning">{waiting === 1 ? "1 change has" : `${waiting} changes have`} not reached Supabase and will be lost.</div>}
            <p>{full ? "Private notes and drafts" : "Ratings, private notes, earlier visits and drafts"} are not in your account. Only a backup brings them back. What is in Supabase stays there and returns when you sign in again.</p>
            <div className="delete-step"><b>Step 1</b><button type="button" onClick={() => void backup().then(() => setSaved(true))}>{saved ? "Backup downloaded — download again" : "1. Download a backup"}</button></div>
            <div className="delete-step"><b>Step 2</b><label>2. Type DELETE to confirm<input value={typed} onChange={(event) => setTyped(event.target.value)} autoCapitalize="characters" autoComplete="off" disabled={!saved} /></label></div>
            <button type="button" className="delete-visit" disabled={!saved || typed.trim() !== "DELETE" || busy || working} onClick={() => { setWorking(true); void wipeDevice(); }}>{busy ? "Sync is running, wait a moment" : working ? "Deleting…" : "Delete everything on this device"}</button>
            <button type="button" onClick={close}>Cancel</button>
          </Dialog>
        </div>
      )}
    </section>
  );
}
