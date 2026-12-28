import { Icon } from "./Icon";
import { type ReactNode } from "react";
import { createPortal } from "react-dom";

// The bar while several things are selected; `children` are its actions.
// On the body: the page is animated, so "fixed" inside it would not hold to the screen.
export function SelectBar({ count, label, stop, children }: { count: number; label: string; stop: () => void; children: ReactNode }) {
  return createPortal(
    <div className="select-bar" role="toolbar" aria-label={label}>
      <button type="button" onClick={stop} aria-label="Stop selecting"><Icon name="close" size={18} /></button>
      <strong role="status">{count} selected</strong>
      {children}
    </div>,
    document.body,
  );
}
