// The six ways the Memories tab can show your visits, each with a small sketch of
// what it looks like, so the choice can be seen before it is made.
import { type ReactNode } from "react";
import { type LoggedView } from "../types";

const sketch = (children: ReactNode) => (
  <svg viewBox="0 0 72 48" width="72" height="48" aria-hidden="true">{children}</svg>
);
const line = "var(--bd-cfd8cd)", ink = "var(--bg-173f2c)", soft = "var(--bd-dff06f)";

const views: Array<{ id: LoggedView; name: string; says: string; picture: ReactNode }> = [
  { id: "list", name: "List", says: "A quiet list by month", picture: sketch(<>
    {[8, 19, 30, 41].map((y) => <g key={y}><circle cx="9" cy={y} r="3" fill={ink} /><rect x="17" y={y - 2} width="46" height="4" rx="2" fill={line} /></g>)}
  </>) },
  { id: "feed", name: "Feed", says: "Big photos, newest first", picture: sketch(<>
    <rect x="12" y="3" width="48" height="27" rx="4" fill={soft} stroke={ink} strokeWidth="1.5" /><circle cx="24" cy="13" r="4" fill={ink} />
    <rect x="12" y="34" width="34" height="4" rx="2" fill={ink} /><rect x="12" y="41" width="22" height="3" rx="1.5" fill={line} />
  </>) },
  { id: "timeline", name: "Timeline", says: "Visits along a line of dates", picture: sketch(<>
    <path d="M16 4v40" stroke={ink} strokeWidth="2" />
    {[9, 24, 39].map((y) => <g key={y}><circle cx="16" cy={y} r="4" fill={soft} stroke={ink} strokeWidth="1.5" /><rect x="26" y={y - 3} width="34" height="6" rx="3" fill={line} /></g>)}
  </>) },
  { id: "scrapbook", name: "Scrapbook", says: "Photos pinned like a journal", picture: sketch(<>
    <rect x="9" y="8" width="30" height="30" rx="3" fill={soft} stroke={ink} strokeWidth="1.5" transform="rotate(-8 24 23)" />
    <rect x="34" y="10" width="30" height="30" rx="3" fill="var(--bg-ffffff)" stroke={ink} strokeWidth="1.5" transform="rotate(7 49 25)" />
    <rect x="40" y="31" width="16" height="3" rx="1.5" fill={line} transform="rotate(7 49 25)" />
  </>) },
  { id: "chapters", name: "Chapters", says: "One photo chapter per month", picture: sketch(<>
    <rect x="8" y="5" width="30" height="5" rx="2.5" fill={ink} />
    {[8, 28, 48].map((x) => <rect key={x} x={x} y="15" width="16" height="16" rx="3" fill={soft} stroke={ink} strokeWidth="1.5" />)}
    <rect x="8" y="37" width="40" height="4" rx="2" fill={line} />
  </>) },
  { id: "deck", name: "Deck", says: "Swipe through one at a time", picture: sketch(<>
    <rect x="22" y="5" width="36" height="34" rx="5" fill={line} /><rect x="17" y="8" width="36" height="34" rx="5" fill="var(--bg-ffffff)" stroke={ink} strokeWidth="1.5" />
    <rect x="12" y="11" width="36" height="34" rx="5" fill={soft} stroke={ink} strokeWidth="1.5" /><rect x="18" y="35" width="20" height="4" rx="2" fill={ink} />
  </>) },
];

export function ViewPicker({ value, onChange }: { value: LoggedView; onChange: (view: LoggedView) => void }) {
  return (
    <div className="view-picks" role="radiogroup" aria-label="Memories view">
      {views.map((view) => (
        <button type="button" role="radio" aria-checked={view.id === value} key={view.id} onClick={() => onChange(view.id)}>
          {view.picture}<b>{view.name}</b><small>{view.says}</small>
        </button>
      ))}
    </div>
  );
}
