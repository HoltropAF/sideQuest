import { useEffect, useState } from "react";
import { Popup } from "./Popup";

type Ask = { title: string; text: string[]; yes: string; danger?: boolean };
type Pending = Ask & { answer: (yes: boolean) => void };

let show: ((pending: Pending) => void) | null = null;

// A short yes or no, as the small centred card. Resolves false when dismissed.
export const confirmPopup = (ask: Ask) => new Promise<boolean>((resolve) => {
  if (!show) return resolve(false);
  show({ ...ask, answer: resolve });
});

export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  useEffect(() => { show = setPending; return () => { show = null; }; }, []);
  if (!pending) return null;
  const finish = (yes: boolean) => { setPending(null); pending.answer(yes); };
  return (
    <Popup title={pending.title} onClose={() => finish(false)} className="confirm-pop">
      {pending.text.map((line) => <p key={line}>{line}</p>)}
      <div className="pop-actions">
        <button type="button" onClick={() => finish(false)}>Cancel</button>
        <button type="button" className={pending.danger ? "danger" : "primary"} onClick={() => finish(true)}>{pending.yes}</button>
      </div>
    </Popup>
  );
}
