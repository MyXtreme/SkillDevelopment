import { useState, type KeyboardEvent } from "react";
import { useListbox } from "@myx/hooks";
import {
  indexSelectGroups,
  type SelectGroup,
  type SelectValue,
} from "./selectModel";

export interface SelectOptions<T extends SelectValue> {
  /** What is being chosen ("Caret motion"); names the trigger and the list. */
  label: string;
  value: T;
  groups: readonly SelectGroup<T>[];
  onChange: (value: T) => void;
}

/** "down" under the trigger, "up" above it when there is no room below. */
export type SelectPlacement = "down" | "up";

/** Below this much room under the trigger, the list opens upward. */
const LIST_ROOM_PX = 220;

/** The box that would cut the list off: the nearest non-visible overflow. */
function clippingBounds(element: HTMLElement): { top: number; bottom: number } {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (getComputedStyle(node).overflowY !== "visible") {
      return node.getBoundingClientRect();
    }
  }
  return { top: 0, bottom: window.innerHeight };
}

function placementFor(trigger: HTMLElement): SelectPlacement {
  const bounds = clippingBounds(trigger);
  const rect = trigger.getBoundingClientRect();
  const below = bounds.bottom - rect.bottom;
  const above = rect.top - bounds.top;
  return below < LIST_ROOM_PX && above > below ? "up" : "down";
}

/**
 * A value picker: grouped options in a listbox under (or above) a compact
 * trigger that shows the current choice.
 */
export function useSelect<T extends SelectValue>({
  label,
  value,
  groups,
  onChange,
}: SelectOptions<T>) {
  const model = indexSelectGroups(groups);
  const selectedIndex = model.options.findIndex((option) => option.value === value);
  const [placement, setPlacement] = useState<SelectPlacement>("down");

  const listbox = useListbox({
    options: model.options,
    selectedIndex,
    onChoose: (option) => {
      if (option.value !== value) onChange(option.value);
    },
  });

  // Measured as the list opens, so it never jumps once shown.
  const place = () => {
    const trigger = listbox.buttonRef.current;
    if (trigger) setPlacement(placementFor(trigger));
  };

  const currentLabel = model.options[selectedIndex]?.label ?? "";
  return {
    ...listbox,
    groups: model.groups,
    placement,
    currentLabel,
    triggerLabel: `${label}: ${currentLabel}`,
    listLabel: label,
    isSelected: (index: number) => index === selectedIndex,
    triggerProps: {
      ...listbox.triggerProps,
      onClick: () => {
        if (!listbox.open) place();
        listbox.triggerProps.onClick();
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === "ArrowDown" && !listbox.open) place();
        listbox.triggerProps.onKeyDown(event);
      },
    },
  };
}
