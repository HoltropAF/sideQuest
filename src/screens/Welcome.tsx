// The first screen for someone new: start empty, look around, or make a copy of your own.
import { Logo } from "../components/Logo";
import { setWelcomed, startDemo } from "../starter";
import { hasSync, ownSite } from "../supabase";
import "../welcome.css";

export function Welcome({ signIn }: { signIn: () => void }) {
  return (
    <main className="welcome">
      <Logo className="welcome-logo" />
      <span className="eyebrow">SideQuest</span>
      <h1>What shall we do?</h1>
      <p>Keep the things you want to do and the places you want to eat, see them on a map, and remember the ones you did.</p>
      <div className="welcome-actions">
        <button type="button" className="welcome-main" onClick={setWelcomed}>{ownSite ? "Start my own list" : "Use it on this device"}</button>
        {!ownSite && <a href="/setup.html">Make it your own</a>}
        {hasSync && ownSite && <button type="button" onClick={() => { setWelcomed(); signIn(); }}>Sign in</button>}
        <button type="button" className="welcome-link" onClick={startDemo}>Try the demo first</button>
      </div>
      <small>{ownSite && hasSync ? "Your list stays on this device unless you sign in. Then it syncs between your devices, by way of your own database."
        : "Everything you add stays on this device. Your own copy, with your own database, also syncs between your devices."}</small>
      {!ownSite && <button type="button" className="welcome-link welcome-owner" onClick={() => { setWelcomed(); signIn(); }}>I already have an account</button>}
      <small className="welcome-by">Built by AnnuhFloor</small>
    </main>
  );
}
