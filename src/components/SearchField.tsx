import { Icon } from "./Icon";

// The search field of every tab: a magnifying glass, and a cross once there is text.
export function SearchField({ value, onChange, label, className = "" }: { value: string; onChange: (value: string) => void; label: string; className?: string }) {
  return (
    <label className={`search ${className}`}>
      <span><Icon name="search" size={18} /></span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={label} aria-label={label} />
      {value && <button type="button" className="search-clear" onClick={() => onChange("")} aria-label="Clear search"><Icon name="close" size={18} /></button>}
    </label>
  );
}
