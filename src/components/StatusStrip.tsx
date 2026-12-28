import { Icon } from "./Icon";
import { useEffect, useState } from "react";
import { applyUpdate, useUpdateReady } from "../updates";

type Strip = { id: string; text: string; action?: { label: string; run: () => void } };

// One slim line at the top for how things stand: offline, a database that does not
// answer, a new version, changes still waiting. Only the most important shows.
export function StatusStrip({ signedIn, unreachable, waiting, syncing, retry }: { signedIn: boolean; unreachable: boolean; waiting: number; syncing: boolean; retry: () => void }) {
  const [online, setOnline] = useState(() => navigator.onLine);
  const ready = useUpdateReady();
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    const change = () => setOnline(navigator.onLine);
    window.addEventListener("online", change);
    window.addEventListener("offline", change);
    return () => {
      window.removeEventListener("online", change);
      window.removeEventListener("offline", change);
    };
  }, []);

  const strip: Strip | null = !online
    ? { id: "offline", text: `You are offline. SideQuest keeps working${signedIn ? ", and your changes sync when you are back" : ""}.` }
    : signedIn && unreachable
      ? { id: "asleep", text: "Your database is not answering. A free Supabase project falls asleep when unused: restore it in the Supabase dashboard. Your changes are kept on this device.", action: { label: "Try again", run: retry } }
      : ready
        ? { id: "update", text: busy ? "Close the open sheet first, so nothing you typed is lost." : "A new version of SideQuest is ready.", action: { label: "Update now", run: () => setBusy(applyUpdate() === "busy") } }
        : signedIn && waiting > 0 && !syncing
          ? { id: "waiting", text: waiting === 1 ? "1 change is waiting to sync." : `${waiting} changes are waiting to sync.`, action: { label: "Sync now", run: retry } }
          : null;
  if (!strip || hidden.includes(strip.id)) return null;
  return (
    <div className={`status-strip ${strip.id}`} role="status">
      <p>{strip.text}</p>
      {strip.action && <button type="button" className="strip-action" onClick={strip.action.run}>{strip.action.label}</button>}
      <button type="button" className="strip-close" onClick={() => setHidden([...hidden, strip.id])} aria-label="Dismiss this message"><Icon name="close" size={18} /></button>
    </div>
  );
}
