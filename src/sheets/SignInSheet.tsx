import { Icon } from "../components/Icon";
import { Logo } from "../components/Logo";
import { Dialog } from "../components/Dialog";
import { type AppModel } from "../useApp";
import { ownSite, supabase } from "../supabase";

export function SignInSheet({ app }: { app: AppModel }) {
  const { authBusy, authError, authOpen, email, sendCode, session, setAuthOpen, setEmail } = app;
  return (
    <>
      {authOpen && (
        <div className="backdrop">
          <Dialog as="form" className="form-sheet" onSubmit={sendCode} onClose={() => setAuthOpen(false)} aria-label="Sign in to sync">
            <button
              type="button"
              aria-label="Close"
              className="close"
              onClick={() => setAuthOpen(false)}
            ><Icon name="close" size={18} /></button>
            <Logo className="auth-logo" />
            <span className="eyebrow">Sync between your devices</span>
            <h1>{session ? "Your account" : "Sign in"}</h1>
            <p className="form-intro">
              <span>Enter your email and a link comes that signs you in.{" "}
              {ownSite ? "The first time, the same link makes your account." : <>This site takes no new accounts. <a href="/setup.html">Make your own copy</a> to sync your own list.</>}</span>
            </p>
            <label>
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {authError && <div className="warning">{authError}</div>}
            <button className="primary" type="submit" disabled={authBusy}>
              {authBusy ? "Please wait…" : "Email me a sign-in link"}
            </button>
            {session && (
              <button
                className="signout"
                type="button"
                onClick={() => {
                  // Only this app: the account is shared, and other apps stay signed in.
                  void supabase.auth.signOut({ scope: "local" });
                  setAuthOpen(false);
                }}
              >
                Sign out
              </button>
            )}
          </Dialog>
        </div>
      )}
    </>
  );
}
