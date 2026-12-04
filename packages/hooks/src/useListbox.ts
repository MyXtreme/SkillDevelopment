import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useDismiss } from "./useDismiss";
import {
  firstEnabledIndex,
  nextEnabledIndex,
  type ListboxItem,
} from "./listboxNavigation";

export interface ListboxOptions<T extends ListboxItem> {
  options: readonly T[];
  /** Index of the current value among the options, -1 if none. */
  selectedIndex: number;
  onChoose: (option: T) => void;
}

/**
 * A button that opens a listbox (aria-activedescendant pattern): opening on
 * the current value, arrows that skip disabled options, Enter/Space to
 * choose, Escape or a click outside to close, focus back on the button.
 */
export function useListbox<T extends ListboxItem>({
  options,
  selectedIndex,
  onChoose,
}: ListboxOptions<T>) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-o${index}`;

  const openList = () => {
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : firstEnabledIndex(options));
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChoose(option);
    close(true);
  };

  useDismiss(rootRef, open, () => setOpen(false));

  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  // Keep the active option in view while moving through a long list.
  useEffect(() => {
    if (!open) return;
    document
      .getElementById(`${listId}-o${activeIndex}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, listId]);

  const onListKeyDown = (event: KeyboardEvent) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex(nextEnabledIndex(options, activeIndex, 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex(nextEnabledIndex(options, activeIndex, -1));
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(firstEnabledIndex(options));
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
    }
  };

  return {
    open,
    activeIndex,
    rootRef,
    buttonRef,
    listRef,
    triggerProps: {
      "aria-haspopup": "listbox" as const,
      "aria-expanded": open,
      "aria-controls": open ? listId : undefined,
      onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault(),
      onClick: () => (open ? close(true) : openList()),
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === "ArrowDown" && !open) {
          event.preventDefault();
          openList();
        }
      },
    },
    listProps: {
      id: listId,
      role: "listbox" as const,
      tabIndex: -1,
      "aria-activedescendant": optionId(activeIndex),
      onKeyDown: onListKeyDown,
    },
    optionProps: (index: number) => ({
      id: optionId(index),
      role: "option" as const,
      onPointerEnter: () => {
        if (!options[index]?.disabled) setActiveIndex(index);
      },
      onClick: () => choose(index),
    }),
  };
}
