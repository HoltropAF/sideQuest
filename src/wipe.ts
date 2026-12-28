// Removes everything SideQuest keeps on this device. Nothing in Supabase is
// touched: no deletion is queued or sent.
import { supabase } from "./supabase";

export const WIPED_KEY = "sq-wiped";

export async function wipeDevice() {
  // This app's session only; the account and other apps are left alone.
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  // Also the session, in case signing out could not reach the server.
  for (const key of Object.keys(localStorage)) if (key.startsWith("sq-") || /^sb-.*-auth-token/.test(key)) localStorage.removeItem(key);
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase("sidequest");
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
  // Tells other open tabs to start over, so they do not write data back.
  localStorage.setItem(WIPED_KEY, String(Date.now()));
  window.location.replace("/");
}
