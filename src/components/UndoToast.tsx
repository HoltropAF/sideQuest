import type { PendingDelete } from "../pendingDelete";

export function UndoToast({ pending, undo }: { pending: PendingDelete | null; undo: () => void }) {
  if (!pending) return null;
  return (
    <div className="undo-toast" role="status">
      <p>{pending.kind === "visit" ? `Deleted a visit to ${pending.label}` : pending.kind === "visits" ? `Deleted ${pending.label}` : pending.kind === "draft" ? `Deleted the draft “${pending.label}”` : `Deleted “${pending.label}”`}</p>
      <button type="button" onClick={undo}>Undo</button>
    </div>
  );
}
