import { useRef, type MouseEvent, type PointerEvent } from "react";

// Holding a finger (or the mouse) still for half a second. The tap that ends the hold
// is swallowed, and moving, scrolling or swiping calls it off.
export function useLongPress(onHold: (id: string) => void) {
  const timer = useRef(0);
  const from = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  const stop = () => window.clearTimeout(timer.current);
  return (id: string) => ({
    onPointerDown: (event: PointerEvent) => {
      stop();
      held.current = false;
      if (event.button !== 0) return;
      from.current = { x: event.clientX, y: event.clientY };
      timer.current = window.setTimeout(() => { held.current = true; onHold(id); }, 500);
    },
    onPointerMove: (event: PointerEvent) => { if (Math.hypot(event.clientX - from.current.x, event.clientY - from.current.y) > 8) stop(); },
    onPointerUp: stop,
    onPointerCancel: stop,
    onContextMenu: (event: MouseEvent) => event.preventDefault(),
    onClickCapture: (event: MouseEvent) => { if (!held.current) return; held.current = false; event.stopPropagation(); event.preventDefault(); },
  });
}
