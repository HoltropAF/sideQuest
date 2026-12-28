import { Icon } from "./Icon";

// One button for every filter, with the number that are on.
export function FilterButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button type="button" className={`filter-button ${count ? "on" : ""}`} onClick={onClick} aria-haspopup="dialog" aria-label={count ? `Filter, ${count} on` : "Filter"}>
      <Icon name="sliders" size={18} />
      <span>Filter</span>
      {count > 0 && <b>{count}</b>}
    </button>
  );
}

// The filters that are on, as one small line that can be cleared.
export function ActiveFilters({ chips, clearAll }: { chips: Array<{ label: string; clear: () => void }>; clearAll: () => void }) {
  if (!chips.length) return null;
  return (
    <div className="active-filters" aria-label="Filters that are on">
      {chips.map((chip) => <button type="button" key={chip.label} onClick={chip.clear} aria-label={`Clear filter ${chip.label}`}>{chip.label} <span aria-hidden="true">×</span></button>)}
      {chips.length > 1 && <button type="button" className="clear-all" onClick={clearAll}>Clear all</button>}
    </div>
  );
}
