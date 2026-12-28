import "./starter";
import { StrictMode, useEffect } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { registerWorker } from "./updates";
import { WIPED_KEY } from "./wipe";
import { copyPhotos, loadPhotos } from "./photoStore";
import { loadCovers } from "./extras";
import { createRoot } from "react-dom/client";
import App from "./App";
import { applyTheme, followDeviceTheme } from "./theme";
import { applyMotion, followMotion } from "./fun/prefs";
import "./theme.css";
import "./index.css";
import "./branding.css";
import "./compass-home.css";
import "./settings.css";
import "./fun/fun.css";
import "./quiet.css";

// Before the first paint, so a dark screen does not flash light.
applyTheme();
followDeviceTheme();
applyMotion();
followMotion();

function Started() {
  useEffect(() => { window.sqStarted = true; document.getElementById("boot-recovery")?.remove(); }, []);
  return null;
}

// Another tab deleted everything: start over rather than write old data back.
window.addEventListener("storage", (event) => { if (event.key === WIPED_KEY) window.location.reload(); });

const start = () => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode><ErrorBoundary><App /><Started /></ErrorBoundary></StrictMode>,
  );
  // Copy photos to the second store once the app is up.
  window.setTimeout(() => void copyPhotos(), 2000);
};
// Photos kept only in the photo store are fetched first; never wait long for it.
void Promise.race([Promise.all([loadPhotos(), loadCovers()]), new Promise((resolve) => setTimeout(resolve, 3000))]).finally(start);

// Not while developing, where a stored copy of the app would only get in the way.
if (import.meta.env.PROD) registerWorker();
