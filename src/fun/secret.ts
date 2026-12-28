import { read, write } from "../storage";
import { applyTheme } from "../theme";
import { say } from "./bus";

// The Easter egg: the first time, it switches to Aurora Teal and says so. Only a small flag is stored.
export function unlockSecret(text: string) {
  const first = !read<boolean>("sq-secret", false);
  write({ "sq-secret": true, ...(first ? { "sq-accent": "aurora-teal" } : {}) });
  if (first) applyTheme();
  window.dispatchEvent(new Event("sq-fun"));
  say(text);
}
