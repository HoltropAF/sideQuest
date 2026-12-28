import { createPortal } from "react-dom";
import { Dialog } from "./Dialog";

// The one small centred card for short questions and choices. It is drawn at the
// top of the page, so nothing around it can change how it looks.
export function Popup({ title, onClose, children, className = "" }: { title: string; onClose: () => void; children: React.ReactNode; className?: string }) {
  return createPortal(
    <div className="backdrop pop-backdrop" onClick={onClose}>
      <Dialog className={`pop-card ${className}`} onClose={onClose} aria-label={title}>
        <h2>{title}</h2>
        {children}
      </Dialog>
    </div>,
    document.body,
  );
}
