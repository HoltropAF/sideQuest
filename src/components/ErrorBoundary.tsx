import { Component, type ReactNode } from "react";
import { clearAppCache, rescueBackup } from "../recover";

async function download() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(await rescueBackup(), null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "sidequest-rescue.json";
  link.click();
  URL.revokeObjectURL(url);
}

// Shown instead of a blank page when a screen fails.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="recovery" role="alert">
        <h1>Something went wrong</h1>
        <p>Your saved data is still on this device. Try reloading first. If that does not help, download a copy of your data, then clear the app cache.</p>
        <button type="button" onClick={() => window.location.reload()}>Reload</button>
        <button type="button" onClick={() => void download()}>Download my data</button>
        <button type="button" onClick={() => void clearAppCache()} disabled={!navigator.onLine}>Clear the app cache and reload</button>
      </main>
    );
  }
}
