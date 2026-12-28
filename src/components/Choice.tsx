// Small controls for Settings: a row of choices that are all in view, and a switch.
import { type ReactNode } from "react";

export function Segmented<T extends string | number>({ label, value, options, onChange, className = "" }: {
  label: string; value: T; options: Array<{ value: T; label: string; mark?: ReactNode }>; onChange: (value: T) => void; className?: string;
}) {
  return (
    <div className={`segmented ${className}`} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button type="button" role="radio" aria-checked={option.value === value} key={String(option.value)} onClick={() => onChange(option.value)}>
          {option.mark}<span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Switch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return <button type="button" className="switch" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}><i /></button>;
}

// A row that shows its current value and opens in place. One is open at a time.
export function Fold({ title, value, children, className = "", open = false }: { title: string; value?: ReactNode; children: ReactNode; className?: string; open?: boolean }) {
  return (
    <details className={`fold ${className}`} name="settings-fold" open={open || undefined}>
      <summary><b>{title}</b>{value !== undefined && <em>{value}</em>}</summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}
