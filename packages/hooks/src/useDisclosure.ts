import { useRef, useState, type KeyboardEvent } from "react";
import { useDismiss } from "./useDismiss";

/**
 * Open/closed state for a panel that closes on Escape or a click outside.
 * Spread `rootProps` on the element that contains the trigger and the panel.
 */
export function useDisclosure<T extends HTMLElement = HTMLDivElement>(
  initiallyOpen = false,
) {
  const [open, setOpen] = useState(initiallyOpen);
  const rootRef = useRef<T>(null);
  const close = () => setOpen(false);

  useDismiss(rootRef, open, close);

  const onKeyDown = (event: KeyboardEvent<T>) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      close();
    }
  };

  return {
    open,
    toggle: () => setOpen((value) => !value),
    close,
    rootProps: { ref: rootRef, onKeyDown },
  };
}
