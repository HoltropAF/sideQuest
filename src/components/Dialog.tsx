import { useEffect, useRef, useState, type HTMLAttributes, type FormEvent } from "react";
import { addLayer, topLayer } from "./layers";

type Props = Omit<HTMLAttributes<HTMLElement>, "onSubmit"> & {
  as?: "section" | "article" | "form";
  onClose: () => void;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
};

// The one dialog: closes with Escape and Back, keeps Tab inside itself and
// returns focus to where it came from.
export function Dialog({ as = "section", onClose, children, onClick, ...rest }: Props) {
  // Typed as a form so that onSubmit fits; the other tags never get one.
  const Tag = as as "form";
  const ref = useRef<HTMLFormElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Read before anything inside takes focus.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    const element = ref.current;
    const remove = addLayer({ close: () => close.current(), element: () => ref.current });
    if (element && !element.contains(document.activeElement)) element.focus({ preventScroll: true });
    return () => {
      remove();
      window.setTimeout(() => {
        const under = topLayer()?.element();
        if (under) {
          if (!under.contains(document.activeElement)) (opener?.isConnected && under.contains(opener) ? opener : under).focus({ preventScroll: true });
        } else if (document.activeElement === document.body) {
          (opener?.isConnected ? opener : document.querySelector<HTMLElement>(".bottom-nav button.selected"))?.focus({ preventScroll: true });
        }
      }, 0);
    };
  }, [opener]);

  return (
    <Tag
      {...rest}
      ref={ref}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      onClick={(event) => { event.stopPropagation(); onClick?.(event); }}
    >
      {children}
    </Tag>
  );
}
