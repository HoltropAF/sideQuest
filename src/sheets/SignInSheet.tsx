import { Icon } from "../components/Icon";
import { Logo } from "../components/Logo";
import { Dialog } from "../components/Dialog";
import { type AppModel } from "../useApp";
import { ownSite, supabase } from "../supabase";

export function SignInSheet({ app }: { app: AppModel }) {
  const { authBusy, authError, authOpen, email, submitAuth, session, setAuthOpen, setEmail } = app;
  return (
    <>
      {authOpen && (
        <div className="backdrop">
          <Dialog as="form" className="form-sheet" onSubmit={submitAuth} onClose={() => setAuthOpen(false)} aria-label={session ? "Your account" : "Sign in to sync"}>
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
              <span>{session ? "Choose a password, and you sign in with it from then on. Other apps with this account may ask you to sign in again." : <>No password yet? Get a link by email once, and then choose one here.{" "}
              {ownSite ? "The first link also makes your account." : <>This site takes no new accounts. <a href="/setup.html">Make your own copy</a> to sync your own list.</>}</>}</span>
            </p>
            {session ? <input type="email" value={session.user.email ?? ""} readOnly hidden autoComplete="username" /> : <label>
              Email
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>}
            <label>
              {session ? "New password" : "Password"}
              <input type="password" name="password" required={!!session} minLength={session ? 8 : undefined} placeholder={session ? "At least 8 characters" : undefined} autoComplete={session ? "new-password" : "current-password"} />
            </label>
            {authError && <div className="warning" role="alert">{authError}</div>}
            <button className="primary" type="submit" disabled={authBusy}>
              {authBusy ? "Please wait…" : session ? "Save password" : "Sign in"}
            </button>
            {!session && <button className="signout" type="submit" value="link" disabled={authBusy}>Email me a link instead</button>}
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
