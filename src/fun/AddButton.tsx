import { useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { Popup } from "../components/Popup";
import { type AppModel } from "../useApp";
import { buzz } from "./haptics";

// The round plus on Home. A tap or a long press opens the choice.
export function AddButton({ app }: { app: AppModel }) {
  const { go, setAiImport, openIdeaForm } = app;
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  const held = useRef(false);
  const start = (kind: "activity" | "food") => { setOpen(false); openIdeaForm(kind); };
  const label = "Add an idea, a food place or a draft";
  return (
    <>
      <button
        type="button"
        className="home-add"
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        onPointerDown={() => { held.current = false; timer.current = window.setTimeout(() => { held.current = true; buzz("tap"); setOpen(true); }, 450); }}
        onPointerUp={() => window.clearTimeout(timer.current)}
        onPointerLeave={() => window.clearTimeout(timer.current)}
        onPointerCancel={() => window.clearTimeout(timer.current)}
        onContextMenu={(event) => event.preventDefault()}
        onClick={() => { if (held.current) { held.current = false; return; } setOpen(true); }}
      >
        <Icon name="plus" size={26} />
      </button>
      {open && (
        <Popup title="Add to SideQuest" onClose={() => setOpen(false)} className="add-choice">
          <button type="button" onClick={() => start("activity")}><Icon name="explore" size={18} /><span><b>Add activity</b><small>Save a new thing to do</small></span></button>
          <button type="button" onClick={() => start("food")}><Icon name="food" size={18} /><span><b>Add food place</b><small>Restaurant, bar or treat</small></span></button>
          <button type="button" onClick={() => start("activity")}><Icon name="saved" size={18} /><span><b>Add draft</b><small>Start an idea and finish it later</small></span></button>
          <button type="button" onClick={() => { setOpen(false); setAiImport(true); }}><Icon name="surprise" size={18} /><span><b>Add with AI</b><small>From links, screenshots or a wish</small></span></button>
          <button type="button" onClick={() => { setOpen(false); go("saved"); }}><Icon name="plus" size={18} /><span><b>Add log</b><small>Choose something you have done</small></span></button>
        </Popup>
      )}
    </>
  );
}
