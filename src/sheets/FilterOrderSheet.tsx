import { Icon } from "../components/Icon";
import { Dialog } from "../components/Dialog";
import { type AppModel } from "../useApp";

export function FilterOrderSheet({ app }: { app: AppModel }) {
  const { activityItems, arrangingFilters, categoryOrder, foodItems, movePriorityCategory, setArrangingFilters, togglePriorityCategory } = app;
  return (
    <>
      {arrangingFilters && (() => {
        const available = [...new Set((arrangingFilters === "food" ? foodItems : activityItems).map((item) => item.category))];
        const preferred = categoryOrder[arrangingFilters].filter((value) => available.includes(value));
        return <div className="backdrop order-backdrop"><Dialog className="filter-order-sheet" onClose={() => setArrangingFilters(null)} aria-label="Choose your first four filters"><button className="close" onClick={() => setArrangingFilters(null)} aria-label="Close filter order"><Icon name="close" size={18} /></button><span className="eyebrow">FILTER ORDER</span><h2>Choose your first four</h2><p>These come first in the filter, in this order. The others follow below them.</p><div className="priority-filter-list">{available.map((value) => { const position = preferred.indexOf(value); return <div className={position >= 0 ? "chosen" : ""} key={value}><button className="priority-toggle" onClick={() => togglePriorityCategory(arrangingFilters, value)}><span>{position >= 0 ? position + 1 : ""}</span><b>{value}</b><small>{position >= 0 ? "Shown first" : "Add to first four"}</small></button>{position >= 0 && <span className="priority-move"><button onClick={() => movePriorityCategory(arrangingFilters, value, -1)} disabled={position === 0} aria-label={`Move ${value} earlier`}>↑</button><button onClick={() => movePriorityCategory(arrangingFilters, value, 1)} disabled={position === preferred.length - 1} aria-label={`Move ${value} later`}>↓</button></span>}</div>; })}</div><button className="primary" onClick={() => setArrangingFilters(null)}>Done</button></Dialog></div>;
      })()}
    </>
  );
}
