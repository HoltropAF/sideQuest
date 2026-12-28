import { createClient } from "@supabase/supabase-js";

// Which database this copy of the app talks to. Everyone's copy has its own: the address
// comes from the settings it was built with (.env.local, or Environment Variables in
// Vercel). Only the author's own deployment falls back to the author's project; any other
// copy without settings has no sync at all, and never reaches that project.
const ownerBuild = typeof __OWNER_BUILD__ !== "undefined" && __OWNER_BUILD__;
const author = ownerBuild ? { url: "https://ubphrbaxvqgdmmcaznee.supabase.co", key: "sb_publishable_PlJ9dwQSHOfngxbPXN-waQ_AuQbMmWi" } : { url: "", key: "" };
const url = import.meta.env.VITE_SUPABASE_URL || author.url;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || author.key;

export const hasSync = Boolean(url && key);
// On the author's site there is no signing up: whoever wants an account makes their own copy.
export const ownSite = !ownerBuild;

// Without settings nothing calls this; the address leads nowhere.
export const supabase = createClient(hasSync ? url : "https://not-set-up.invalid", hasSync ? key : "none", {
  auth: { persistSession: hasSync, autoRefreshToken: hasSync, detectSessionInUrl: hasSync },
});
