import { Icon } from "./Icon";
import { Dialog } from "./Dialog";
import { type FormEvent } from "react";
import { useUnsaved } from "./useUnsaved";

export function Sheet({
  title,
  close,
  submit,
  children,
}: {
  title: string;
  close: () => void;
  submit: (e: FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
}) {
  const form = useUnsaved(close);
  return (
    <div className="backdrop">
      <Dialog as="form" className="form-sheet" onSubmit={submit} onInput={form.onInput} onClose={() => void form.close()} aria-label={title}>
        <button type="button" className="close" onClick={() => void form.close()} aria-label="Close"><Icon name="close" size={18} /></button>
        <span className="eyebrow">SideQuest</span>
        <h1>{title}</h1>
        {children}
      </Dialog>
    </div>
  );
}
