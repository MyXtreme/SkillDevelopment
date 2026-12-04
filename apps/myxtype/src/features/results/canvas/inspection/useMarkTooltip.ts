import { useState, type RefObject } from "react";
import { placeTooltip, type TooltipPlacement } from "./markTooltip";

export interface ActiveMark extends TooltipPlacement {
  index: number;
}

/**
 * Which marked character shows its tooltip, and where: measured against the
 * wrapper so the tooltip stays inside the passage.
 */
export function useMarkTooltip(wrapRef: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState<ActiveMark | null>(null);

  const showFor = (element: HTMLElement | null) => {
    const mark = element?.closest<HTMLElement>("[data-mark]");
    const wrap = wrapRef.current;
    if (!mark || !wrap) {
      setActive(null);
      return;
    }
    setActive({
      index: Number(mark.dataset.index),
      ...placeTooltip(mark.getBoundingClientRect(), wrap.getBoundingClientRect()),
    });
  };

  return { active, showFor, hide: () => setActive(null) };
}
