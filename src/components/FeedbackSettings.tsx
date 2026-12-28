import { Icon } from "./Icon";
import { useEffect, useState, type FormEvent } from "react";
import { newFeedback, QUEUE_KEY, sendFeedback, type Feedback, type FeedbackKind } from "../feedback";
import { read, write } from "../storage";
import { newId } from "../sync/engine";
import { Dialog } from "./Dialog";

const kinds: Array<[FeedbackKind, string]> = [["bug", "Something is broken"], ["looks_wrong", "Something looks wrong"], ["idea", "I have an idea"]];

export function FeedbackSettings({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>("bug");
  // Kept while typing, so closing the sheet by accident loses nothing.
  const [message, setMessage] = useState(() => read("sq-feedback-draft", ""));
  const [result, setResult] = useState("");
  const [waiting, setWaiting] = useState(() => read<Feedback[]>(QUEUE_KEY, []).length);

  useEffect(() => {
    const send = () => void sendFeedback().then(setWaiting);
    send();
    window.addEventListener("online", send);
    return () => window.removeEventListener("online", send);
  }, [signedIn]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) return;
    const stored = write({ [QUEUE_KEY]: [...read<Feedback[]>(QUEUE_KEY, []), newFeedback(newId(), kind, message)], "sq-feedback-draft": "" });
    if (!stored) return setResult("Couldn’t keep your message: this browser’s storage is full. Copy it, free some space and try again.");
    setMessage("");
    setOpen(false);
    const left = await sendFeedback();
    setWaiting(left);
    setResult(left ? "Kept on this device. It is sent when you are online and signed in." : "Thank you, your message was sent.");
  };

  return (
    <section className="settings-section">
      <h2>Feedback</h2>
      <button type="button" className="settings-row" onClick={() => { setResult(""); setOpen(true); }}><span><b>Send feedback</b><small>{waiting ? `${waiting} waiting to be sent` : signedIn ? "A problem or an idea" : "Sent once you are signed in"}</small></span><strong>›</strong></button>
      {result && <p className="settings-storage-note" role="status">{result}</p>}
      {open && (
        <div className="backdrop">
          <Dialog as="form" className="form-sheet" onClose={() => setOpen(false)} onSubmit={(event) => void submit(event)} aria-label="Send feedback">
            <button type="button" className="close" onClick={() => setOpen(false)} aria-label="Close"><Icon name="close" size={18} /></button>
            <h1>Send feedback</h1>
            <label>What is it about?<select value={kind} onChange={(event) => setKind(event.target.value as FeedbackKind)}>{kinds.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label>Your message<textarea required maxLength={4000} value={message} onChange={(event) => { setMessage(event.target.value); write({ "sq-feedback-draft": event.target.value }); }} /></label>
            <p className="form-intro">Sent with your app version and screen size. Your ideas and visits are not included.</p>
            <button type="submit" className="primary">Send</button>
          </Dialog>
        </div>
      )}
    </section>
  );
}
