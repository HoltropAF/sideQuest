// What another app shared, waiting for one answer: activity or food place. It then is a
// draft, so nothing is lost when the form is closed.
import { useState } from "react";
import { type AppModel } from "../useApp";
import { Icon } from "./Icon";
import { Popup } from "./Popup";
import { readShared, type Shared } from "../shared";
import { type Kind } from "../types";

// Read once, and taken out of the address so a reload does not add it again.
const arrived: Shared | null = readShared(window.location.search);
if (arrived) window.history.replaceState(window.history.state, "", window.location.pathname);

export function SharedIdea({ app }: { app: AppModel }) {
  const [shared, setShared] = useState(arrived);
  if (!shared) return null;
  const take = (kind: Kind) => { if (app.addShared(shared, kind)) setShared(null); };
  return (
    <Popup title="Save to SideQuest?" onClose={() => setShared(null)} className="add-choice shared-pop">
      <p><b>{shared.name}</b>{shared.website && <small>{new URL(shared.website).hostname.replace(/^www\./, "")}</small>}</p>
      <button type="button" onClick={() => take("activity")}><Icon name="explore" size={18} /><span><b>It’s an activity</b><small>Something to do</small></span></button>
      <button type="button" onClick={() => take("food")}><Icon name="food" size={18} /><span><b>It’s a food place</b><small>Restaurant, bar or treat</small></span></button>
    </Popup>
  );
}
