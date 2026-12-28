import { useCallback, useEffect, useRef, useState } from "react";
import { commitDelete, PENDING_KEY, UNDO_MS, type Changes, type PendingDelete } from "./pendingDelete";
import { read, write } from "./storage";

export function useUndoableDelete(apply: (changes: Changes) => void, failed: () => void) {
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const current = useRef<PendingDelete | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const handlers = useRef({ apply, failed });
  handlers.current = { apply, failed };

  const finish = useCallback(() => {
    window.clearTimeout(timer.current);
    const waiting = current.current;
    current.current = null;
    setPending(null);
    if (!waiting) return;
    const changes = commitDelete(waiting);
    if (changes) handlers.current.apply(changes);
    else handlers.current.failed();
  }, []);

  // One at a time: asking for the next delete finishes the one before.
  const request = useCallback((next: PendingDelete) => {
    finish();
    if (!write({ [PENDING_KEY]: next })) return handlers.current.failed();
    current.current = next;
    setPending(next);
    timer.current = window.setTimeout(finish, UNDO_MS);
  }, [finish]);

  const undo = useCallback(() => {
    window.clearTimeout(timer.current);
    current.current = null;
    setPending(null);
    write({ [PENDING_KEY]: null });
  }, []);

  // A delete left over from before the app closed.
  useEffect(() => {
    const left = read<PendingDelete | null>(PENDING_KEY, null);
    if (left && !current.current) {
      current.current = left;
      finish();
    }
    return () => window.clearTimeout(timer.current);
  }, [finish]);

  // Forget it, as when a restore replaces everything.
  return { pending, request, undo, forget: undo };
}
