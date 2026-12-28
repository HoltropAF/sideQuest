import { useRef, useState, type ReactNode, type PointerEvent } from "react";

// Swipe a card left to delete it, or right for `right` (log or edit a visit). Vertical movement scrolls
// as usual, and both are reachable from the card's details for everyone else. Without
// `onDelete` (built-in ideas) the card does not move to the left.
export function SwipeRow({ onDelete, onRight, right = "✓ Log visit", children }: { onDelete?: () => void; onRight: () => void; right?: string; children: ReactNode }) {
  const [offset, setOffset] = useState(0);
  const start = useRef<{ x: number; y: number; width: number } | null>(null);
  const sideways = useRef(false);
  const swiped = useRef(false);

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    start.current = { x: event.clientX, y: event.clientY, width: event.currentTarget.offsetWidth };
    sideways.current = false;
    swiped.current = false;
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    if (!sideways.current) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { start.current = null; return; }
      if (Math.abs(dx) < 12) return;
      sideways.current = true;
      swiped.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setOffset(onDelete ? dx : Math.max(0, dx));
  };
  const finish = (cancelled: boolean) => {
    const far = start.current && Math.abs(offset) > start.current.width * 0.4;
    start.current = null;
    setOffset(0);
    if (!far || cancelled) return;
    if (offset < 0) onDelete?.();
    else onRight();
  };

  return (
    <div className="swipe-row">
      {offset < 0 && <span className="swipe-label" aria-hidden="true">Delete</span>}
      {offset > 0 && <span className="swipe-label log" aria-hidden="true">{right}</span>}
      <div
        className={`swipe-content ${offset ? "moving" : ""}`}
        style={offset ? { transform: `translateX(${offset}px)`, transition: "none" } : undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => finish(false)}
        onPointerCancel={() => finish(true)}
        // A swipe is not also a tap on the card.
        onClickCapture={(event) => { if (swiped.current) { event.stopPropagation(); event.preventDefault(); swiped.current = false; } }}
      >
        {children}
      </div>
    </div>
  );
}
