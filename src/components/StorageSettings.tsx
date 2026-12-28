import { useEffect, useState } from "react";
import { copyPhotos, MIRROR_KEY, type MirrorStatus } from "../photoStore";
import { clearAppCache } from "../recover";
import { read, write } from "../storage";
import { confirmPopup } from "./confirm";

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : bytes < 1024 ** 3 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024 ** 3)} GB`);

function measure() {
  let total = 0, cached = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!;
    if (!key.startsWith("sq-")) continue;
    const length = (localStorage.getItem(key) || "").length;
    total += length;
    if (key === "sq-remote-rows") cached += length;
  }
  return { total, cached };
}

export function StorageSettings({ waiting }: { waiting: number }) {
  const [used, setUsed] = useState(measure);
  const [device, setDevice] = useState("");
  const [copy, setCopy] = useState<MirrorStatus | null>(() => read<MirrorStatus | null>(MIRROR_KEY, null));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void navigator.storage?.estimate?.().then(({ usage, quota }) => {
      if (usage !== undefined && quota) setDevice(`${size(usage)} of about ${size(quota)} that the browser allows`);
    });
  }, []);

  const check = async () => {
    setBusy(true);
    setCopy(await copyPhotos());
    setUsed(measure());
    setBusy(false);
  };
  const clear = async () => {
    if (!(await confirmPopup({ title: "Clear the cached copy?", text: ["This clears the cached copy of the app and of your stored collection.", "Your ideas, visits, photos, favourites and waiting changes stay. SideQuest reloads and fetches the rest again."], yes: "Clear the copy" }))) return;
    write({ "sq-remote-rows": [] });
    void clearAppCache();
  };

  return (
    <section className="settings-section">
      <h2>On this device</h2>
      <p className="settings-storage-note">Your saved data takes {size(used.total)} of browser storage, which holds about 5 MB.{device && ` In all, SideQuest uses ${device}.`}</p>
      <button type="button" className="settings-row" onClick={() => void check()} disabled={busy}><span><b>{busy ? "Checking…" : "Photo copy"}</b><small>{!copy ? "Not checked yet" : copy.error ? `Failed: ${copy.error}. Your photos are still where they were.` : `${copy.count} photos copied and checked (${size(copy.bytes)})`}</small></span><strong>↻</strong></button>
      <button type="button" className="settings-row" onClick={() => void clear()} disabled={!navigator.onLine}><span><b>Clear cached data</b><small>{navigator.onLine ? `The app and a ${size(used.cached)} copy of your collection${waiting ? `; ${waiting} waiting ${waiting === 1 ? "change stays" : "changes stay"}` : ""}` : "Connect to the internet first"}</small></span><strong>↺</strong></button>
    </section>
  );
}
