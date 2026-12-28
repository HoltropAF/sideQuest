// The one filter of the app: binder tabs with rows to tick, at the bottom of the screen.
import { useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { Popup } from "./Popup";
import { Glyph } from "./Scene";
import { HOME, NOWHERE, flip, type Option, type Picked } from "../filters";
import { sceneFor } from "../scene";
import { type Kind } from "../types";

type FilterTab = { id: string; label: string; count: number; content: ReactNode };

export function TickRow({ label, count, checked, icon, onChange }: { label: string; count?: number; checked: boolean; icon?: ReactNode; onChange: () => void }) {
  return (
    <button type="button" className="tick-row" role="checkbox" aria-checked={checked} onClick={onChange}>
      {icon}<span>{label}</span>{count !== undefined && <small>{count}</small>}<i aria-hidden="true">{checked ? "✓" : ""}</i>
    </button>
  );
}

export function WhatRows({ rows, picked, kindOf, onChange }: { rows: Option[]; picked: Picked; kindOf: (category: string) => Kind; onChange: (next: Picked) => void }) {
  return <>{rows.map(({ value, count }) => <TickRow key={value} label={value} count={count} checked={picked.what.includes(value)} icon={<Glyph kind={sceneFor({ name: kindOf(value) === "food" ? value : "", area: "", category: value, kind: kindOf(value) })} />} onChange={() => onChange({ ...picked, what: flip(picked.what, value) })} />)}</>;
}

export function WhereRows({ rows, picked, onChange }: { rows: Option[]; picked: Picked; onChange: (next: Picked) => void }) {
  return <>{rows.map(({ value, count }) => <TickRow key={value} label={value} count={count} checked={picked.where.includes(value)} icon={value === HOME ? <Glyph kind="house" /> : <Icon name={value === NOWHERE ? "map" : "pin"} size={21} />} onChange={() => onChange({ ...picked, where: flip(picked.where, value) })} />)}</>;
}

export function FilterSheet({ tabs, result, clear, canClear, onClose }: { tabs: FilterTab[]; result: string; clear: () => void; canClear: boolean; onClose: () => void }) {
  const [open, setOpen] = useState(tabs[0].id);
  return (
    <Popup title="Filter" onClose={onClose} className="filter-pop">
      <button type="button" className="filter-clear" onClick={clear} disabled={!canClear}>Clear</button>
      <div className="filter-tabs" role="tablist" aria-label="Filter by">
        {tabs.map((tab) => <button type="button" role="tab" key={tab.id} id={`filter-tab-${tab.id}`} aria-selected={open === tab.id} aria-controls="filter-panel" onClick={() => setOpen(tab.id)}>{tab.label}{tab.count > 0 && <b>{tab.count}</b>}</button>)}
      </div>
      <div className="filter-panel" id="filter-panel" role="tabpanel" aria-labelledby={`filter-tab-${open}`} key={open}>{tabs.find((tab) => tab.id === open)?.content}</div>
      <div className="pop-actions"><button type="button" className="primary" onClick={onClose}>{result}</button></div>
    </Popup>
  );
}
