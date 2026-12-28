import { useEffect, useRef, useState } from "react";
import { addImported, IMPORT_UNDO_MS, releaseImported, undoImported } from "./importIdeas";
import { removeCover, setPriority } from "./extras";
import { read } from "./storage";
import type { Item } from "./types";

// The one import that can still be undone. It lives beside the app, so Undo stays on screen
// whichever tab is open.
export function useIdeaImport(apply: (changes: { items: Item[]; saved?: string[] }) => void, say: (message: string) => void) {
  const [pending, setPending] = useState<string[] | null>(null);
  const current = useRef<string[] | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const handlers = useRef({ apply, say });
  handlers.current = { apply, say };

  const take = () => {
    window.clearTimeout(timer.current);
    const ids = current.current;
    current.current = null;
    setPending(null);
    return ids;
  };
  const finish = () => {
    const ids = take();
    const items = ids && releaseImported(ids);
    if (items) handlers.current.apply({ items });
  };
  const add = (ideas: Item[]) => {
    finish();
    const result = addImported(ideas);
    if (!result) return false;
    handlers.current.apply({ items: result.items });
    current.current = result.ids;
    setPending(result.ids);
    timer.current = window.setTimeout(finish, IMPORT_UNDO_MS);
    return true;
  };
  const undo = () => {
    const ids = take();
    if (!ids) return;
    const result = undoImported(ids);
    if (!result) return handlers.current.say("Couldn’t undo: this browser’s storage is full or blocked");
    handlers.current.apply({ items: result.items, saved: result.saved });
    for (const id of result.removed) {
      setPriority(id, false);
      void removeCover(id);
    }
    handlers.current.say(result.kept ? `Import undone, except ${result.kept} with a logged visit` : "Import undone");
  };
  // Closed during the Undo time: hand them to the sync when that time is up.
  useEffect(() => {
    const held = read<Item[]>("sq-items", []).filter((item) => item.holdUntil);
    if (!held.length) return () => window.clearTimeout(timer.current);
    const wait = Math.max(0, ...held.map((item) => item.holdUntil! - Date.now()));
    const later = window.setTimeout(() => {
      const items = releaseImported(held.map((item) => item.id));
      if (items) handlers.current.apply({ items });
    }, Math.min(wait, IMPORT_UNDO_MS));
    return () => { window.clearTimeout(later); window.clearTimeout(timer.current); };
  }, []);

  // forget: a restore or a wipe replaced everything, so there is nothing left to take back.
  return { pending, add, undo, forget: () => { take(); } };
}
