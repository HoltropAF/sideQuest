import { useRef } from "react";
import { confirmPopup } from "./confirm";

// For a form: once something has been filled in, closing it (with Back, Escape or the
// cross) asks first, so that nobody loses a story to a slip of the thumb.
export function useUnsaved(close: () => void) {
  const touched = useRef(false);
  const asking = useRef(false);
  return {
    onInput: () => { touched.current = true; },
    close: async () => {
      if (!touched.current) return close();
      if (asking.current) return;
      asking.current = true;
      const leave = await confirmPopup({ title: "Close without saving?", text: ["What you filled in here is lost."], yes: "Don’t save", danger: true });
      asking.current = false;
      if (leave) close();
    },
  };
}
