// One stack for everything that lies on top of a screen. Back, Escape and focus
// act on the top one only. Each open layer owns one history entry; changes are
// settled a moment later, so that swapping one sheet for another reuses it.
type Layer = { close: () => void; element: () => HTMLElement | null };

const stack: Layer[] = [];
let entries = 0;
let settling = false;
let unwinding = false;
let pendingState: Record<string, unknown> | null = null;
let onTabBack: ((event: PopStateEvent) => void) | null = null;

export const topLayer = () => stack[stack.length - 1];

function settle() {
  settling = false;
  if (unwinding) return;
  if (stack.length > entries) {
    for (; entries < stack.length; entries++) window.history.pushState({ ...(window.history.state || {}), sqLayer: true }, "");
  } else if (stack.length < entries) {
    const extra = entries - stack.length;
    entries = stack.length;
    unwinding = true;
    window.history.go(-extra);
  } else flush();
}

const later = () => {
  if (settling) return;
  settling = true;
  window.setTimeout(settle, 0);
};

function flush() {
  if (!pendingState) return;
  window.history.pushState(pendingState, "");
  pendingState = null;
}

// A new history entry for a screen change. While sheets are still closing it
// waits, so that closing them cannot undo the change.
export function pushScreen(state: Record<string, unknown>) {
  pendingState = { ...(window.history.state || {}), ...state, sqLayer: false };
  if (!entries && !unwinding) flush();
  else later();
}

export function addLayer(layer: Layer) {
  stack.push(layer);
  later();
  return () => {
    const index = stack.indexOf(layer);
    if (index >= 0) stack.splice(index, 1);
    later();
  };
}

export function listenForBack(handler: (event: PopStateEvent) => void) {
  onTabBack = handler;
  return () => { onTabBack = null; };
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';

window.addEventListener("popstate", (event) => {
  if (unwinding) {
    unwinding = false;
    flush();
    if (stack.length !== entries) later();
    return;
  }
  const top = topLayer();
  if (entries && top) {
    // Back with a sheet open closes that sheet and nothing else.
    entries -= 1;
    top.close();
    later();
    return;
  }
  onTabBack?.(event);
});

window.addEventListener("keydown", (event) => {
  const top = topLayer();
  const element = top?.element();
  if (!top || !element) return;
  if (event.key === "Escape") {
    event.preventDefault();
    top.close();
    return;
  }
  if (event.key !== "Tab") return;
  const items = [...element.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((item) => item.getClientRects().length > 0);
  if (!items.length) return event.preventDefault();
  const first = items[0];
  const last = items[items.length - 1];
  const inside = element.contains(document.activeElement) && document.activeElement !== element;
  if (event.shiftKey && (!inside || document.activeElement === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
    event.preventDefault();
    first.focus();
  }
});
