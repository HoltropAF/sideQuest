import { useEffect, useState } from "react";

const PULL = 90;

// Pull down from the top of a screen to sync. Ignored on the map, inside sheets
// and for sideways movement; moving back up before letting go cancels it.
export function PullToSync({ enabled, sync }: { enabled: boolean; sync: () => void }) {
  const [distance, setDistance] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let start: { x: number; y: number } | null = null;
    let pulled = 0;
    const reset = () => { start = null; pulled = 0; setDistance(0); };
    const begin = (event: TouchEvent) => {
      const target = event.target as Element;
      if (event.touches.length !== 1 || window.scrollY > 0 || target.closest(".backdrop, [role=dialog], .leaflet-container, .map-page, input, select, textarea")) return;
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };
    const move = (event: TouchEvent) => {
      if (!start) return;
      // A second finger makes it a different gesture.
      if (event.touches.length !== 1) return reset();
      const dx = Math.abs(event.touches[0].clientX - start.x);
      const dy = event.touches[0].clientY - start.y;
      if (dx > Math.abs(dy) || window.scrollY > 0) return reset();
      pulled = Math.max(0, dy);
      setDistance(Math.min(pulled, PULL));
    };
    const end = () => {
      if (pulled >= PULL) sync();
      reset();
    };
    window.addEventListener("touchstart", begin, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end);
    window.addEventListener("touchcancel", reset);
    return () => {
      window.removeEventListener("touchstart", begin);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", end);
      window.removeEventListener("touchcancel", reset);
    };
  }, [enabled, sync]);

  if (!distance) return null;
  return <div className="pull-hint" role="status" style={{ opacity: distance / PULL }}>{distance >= PULL ? "Let go to sync" : "Pull to sync"}</div>;
}
