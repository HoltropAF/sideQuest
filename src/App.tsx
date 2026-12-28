import { useRef, useState } from "react";
import { pickIdea, rolled } from "./fun/dice";
import { buzz } from "./fun/haptics";
import { motionOn } from "./fun/prefs";
import { say } from "./fun/bus";
import { isVisit } from "./visits";
import { UndoToast } from "./components/UndoToast";
import { StatusStrip } from "./components/StatusStrip";
import { ConfirmHost } from "./components/confirm";
import { PullToSync } from "./components/PullToSync";
import { FunLayer } from "./fun/FunLayer";
import { loadingLines, pick } from "./fun/phrases";
import { Collection } from "./screens/Collection";
import { DetailsSheet } from "./sheets/DetailsSheet";
import { FilterOrderSheet } from "./sheets/FilterOrderSheet";
import { FirstSyncSheet } from "./sheets/FirstSyncSheet";
import { Home } from "./screens/Home";
import { Icon } from "./components/Icon";
import { type IconName, type Tab } from "./types";
import { IdeaFormSheet } from "./sheets/IdeaForm";
import { LogFormSheet } from "./sheets/LogForm";
import { Logged } from "./screens/Logged";
import { Settings } from "./screens/Settings";
import { BadgeWatcher } from "./screens/Badges";
import { SharedIdea } from "./components/SharedIdea";
import { ExamplePicker } from "./components/ExamplePicker";
import { AiImport } from "./components/ImportIdeas";
import { Moments } from "./components/Moments";
import { hasSync } from "./supabase";
import { Welcome } from "./screens/Welcome";
import { useWelcomed } from "./starter";
import { SignInSheet } from "./sheets/SignInSheet";
import { useApp } from "./useApp";
import { useHomeButton } from "./homeButton";
import { StarCompass } from "./components/StarCompass";

export default function App() {
  const app = useApp();
  const homeButton = useHomeButton();
  const isWelcomed = useWelcomed();
  // A secret: hold the Home button for a second and the compass spins, then opens an
  // idea you have not done yet.
  const [spinning, setSpinning] = useState(false);
  const holdTimer = useRef(0);
  const held = useRef(false);
  const stopHold = () => window.clearTimeout(holdTimer.current);
  const startHold = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      const done = new Set(app.visits.filter(isVisit).map((visit) => visit.itemId));
      const idea = pickIdea(app.all.filter((item) => item.recommended !== false), done, Math.random());
      if (!idea) return;
      buzz("tap");
      const open = () => { setSpinning(false); rolled(idea.id); app.go("home"); app.setSelected(idea); say(`The compass has chosen: ${idea.name}`); };
      if (!motionOn()) return open();
      setSpinning(true);
      window.setTimeout(open, 900);
    }, 800);
  };
  const { go, remote, rows, session, setAuthOpen, setStorageError, storageError, sync, tab, toast } = app;
  // One line per start, so it does not change while it is on screen.
  const [loadingText] = useState(() => pick(loadingLines, Math.floor(Math.random() * loadingLines.length)));
  return (
    <main className="app-shell">
      <FunLayer />
      <StatusStrip signedIn={Boolean(session)} unreachable={sync.unreachable} waiting={sync.waiting} syncing={sync.syncing} retry={() => void sync.syncNow()} />
      <PullToSync enabled={Boolean(session)} sync={app.sync.syncNow} />
      {storageError && <div className="storage-error" role="alert"><p>{storageError}</p><button type="button" onClick={() => setStorageError("")} aria-label="Dismiss message"><Icon name="close" size={18} /></button></div>}
      {sync.syncing && !rows.length && <div className="sync-loading" role="status"><Icon name="compass" size={15} /> {loadingText}</div>}
      <Home app={app} />
      <Collection app={app} />
      <Logged app={app} />
      <Settings app={app} />
      <BadgeWatcher app={app} />
      {!isWelcomed && !session && <Welcome signIn={() => setAuthOpen(true)} />}
      {hasSync && <button
        className={`sync-status ${session ? "connected" : ""}`}
        onClick={() => setAuthOpen(true)}
      >
        <Icon name="cloud" size={15} /> {session ? `${remote.length} synced` : "Sign in to sync"}
      </button>}
      <nav className="bottom-nav">
        {(
          [
            ["activity", "explore", "Activities"],
            ["food", "food", "Food"],
            ["home", null, ""],
            ["saved", "saved", "Memories"],
            ["settings", "settings", "Settings"],
          ] as [Tab, IconName | null, string][]
        ).map(([id, icon, label]) => (
          <button
            key={id}
            onClick={() => { if (id === "home" && held.current) { held.current = false; return; } go(id); }}
            className={`${id === "home" ? `home-button ${homeButton === "compass" ? "compass" : "star"} ${spinning ? "spinning" : ""}` : ""} ${tab === id ? "selected" : ""}`}
            aria-label={id === "home" ? "Home" : undefined}
            {...(id === "home" ? { onPointerDown: startHold, onPointerUp: stopHold, onPointerLeave: stopHold, onPointerCancel: stopHold, onContextMenu: (event: React.MouseEvent) => event.preventDefault() } : {})}
          >
            {id === "home" ? (
              homeButton !== "compass" ? <StarCompass trail={homeButton === "trail"} /> : <img src="/home-compass.png" alt="" />
            ) : (
              <span><Icon name={icon!} size={22} /></span>
            )}
            {label}
          </button>
        ))}
      </nav>
      <SharedIdea app={app} />
      {app.aiImport && <AiImport existing={app.importExisting} signedIn={Boolean(session)} backup={app.exportData} add={app.importing.add} onClose={() => app.setAiImport(false)} />}
      {app.examples && <ExamplePicker existing={app.importExisting} add={app.importing.add} onClose={() => app.setExamples(false)} />}
      <Moments app={app} />
      <DetailsSheet app={app} />
      <IdeaFormSheet app={app} />
      <LogFormSheet app={app} />
      <FilterOrderSheet app={app} />
      <FirstSyncSheet app={app} />
      <SignInSheet app={app} />
      <div className="toast-stack" id="toast-stack">
        {toast && <div className="toast" role="status">✓ {toast}</div>}
        <UndoToast pending={app.deleting.pending} undo={app.deleting.undo} />
        {app.importing.pending && <div className="undo-toast import-undo" role="status"><p>Added {app.importing.pending.length} {app.importing.pending.length === 1 ? "idea" : "ideas"}</p><button type="button" onClick={app.importing.undo}>Undo</button></div>}
      </div>
      <ConfirmHost />
    </main>
  );
}
