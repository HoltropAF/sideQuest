import { Icon } from "./Icon";
import { useEffect, useState } from "react";
import { parseChangelog, type Release } from "../changelog";
import { read, write } from "../storage";
import { applyUpdate, checkForUpdate, useUpdateReady, type CheckResult } from "../updates";
import { Dialog } from "./Dialog";

const results: Record<CheckResult, string> = {
  ready: "A new version is ready.",
  current: "You have the latest version.",
  offline: "You are offline. Connect and check again.",
  unavailable: "Could not check. Close SideQuest completely and open it again while online.",
};

// One line at the top of Settings, on every tab: the version, the update check and What's new.
export function VersionSettings() {
  const [release, setRelease] = useState<Release | null>(null);
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");
  const [unseen, setUnseen] = useState(false);
  const ready = useUpdateReady();

  useEffect(() => {
    let current = true;
    void fetch("/changelog.md").then((response) => (response.ok ? response.text() : "")).then((text) => {
      const found = parseChangelog(text).find((entry) => entry.version === __APP_VERSION__);
      if (current && found) setRelease(found);
    }).catch(() => {});
    setUnseen(read("sq-seen-version", "") !== __APP_VERSION__);
    return () => { current = false; };
  }, []);

  const seen = () => {
    setOpen(true);
    setUnseen(false);
    write({ "sq-seen-version": __APP_VERSION__ });
  };
  const check = async () => {
    setChecking(true);
    setMessage("");
    setMessage(results[await checkForUpdate()]);
    setChecking(false);
  };

  return (
    <div className="version-bar">
      <p className="version-line" title={`SideQuest ${__APP_VERSION__} · build ${__APP_BUILD__} · ${__APP_DATE__}`}>v{__APP_VERSION__}</p>
      {ready
        ? <button type="button" onClick={() => setMessage(applyUpdate() === "busy" ? "Close the open sheet first." : "Updating…")}>Update now</button>
        : <button type="button" onClick={() => void check()} disabled={checking}>{checking ? "Checking…" : "Check for updates"}</button>}
      {release && <button type="button" onClick={seen}>What’s new{unseen && <i className="unseen" aria-label="not read yet" />}</button>}
      {message && <p className="version-status" role="status">{message}</p>}
      {open && release && (
        <div className="backdrop" onClick={() => setOpen(false)}>
          <Dialog className="form-sheet" onClose={() => setOpen(false)} aria-label="What’s new">
            <button type="button" className="close" onClick={() => setOpen(false)} aria-label="Close"><Icon name="close" size={18} /></button>
            <span className="eyebrow">VERSION {release.version}{release.date && ` · ${release.date}`}</span>
            <h1>What’s new</h1>
            <ul className="release-notes">{release.items.map((item) => <li key={item}>{item}</li>)}</ul>
          </Dialog>
        </div>
      )}
    </div>
  );
}
