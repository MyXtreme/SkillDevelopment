import { useState, type KeyboardEvent, type RefObject } from "react";

/**
 * Roving focus over the marked characters: Left/Right move between them in
 * reading order; only one is in the tab order at a time.
 */
export function useMarkNavigation(scrollRef: RefObject<HTMLElement | null>) {
  const [focusIndex, setFocusIndex] = useState<number | null>(null);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const target = event.target as HTMLElement;
    if (!target.dataset.mark) return;
    const marks = Array.from(
      scrollRef.current?.querySelectorAll<HTMLElement>("[data-mark]") ?? [],
    );
    const at = marks.indexOf(target);
    const next = marks[at + (event.key === "ArrowRight" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    setFocusIndex(Number(next.dataset.index));
    next.focus();
  };

  return { focusIndex, onKeyDown };
}
