import { useLayoutEffect, useRef } from "react";
import type { CaretMotion } from "../preferences/typingPrefsSlice";

interface CaretPositionOptions {
  /** The span the caret sits before (by text index), or null. */
  getAnchor: () => HTMLElement | null;
  /** Changes whenever the caret should move (index, extras, text). */
  moveKey: string;
  /** A new passage: the caret jumps there whatever the motion. */
  textKey: string;
  motion: CaretMotion;
}

/**
 * Places the one caret element over the text, before its anchor span.
 *
 * The caret's line always sits on the same row of the view (the text
 * scrolls by whole lines under it), so only its horizontal move is animated
 * (a CSS transition on `transform`). The vertical move (`top`) always snaps,
 * in step with the scroll. With flow, a line change therefore reads as a
 * sweep back along the row to the new line's start. With glide, it snaps.
 * The position is written straight to the element, so typing does not
 * re-render for it.
 */
export function useCaretPosition({
  getAnchor,
  moveKey,
  textKey,
  motion,
}: CaretPositionOptions) {
  const caretRef = useRef<HTMLSpanElement>(null);
  const last = useRef<{ y: number; textKey: string } | null>(null);
  const placeRef = useRef<(allowAnimate: boolean) => void>(() => {});

  useLayoutEffect(() => {
    placeRef.current = (allowAnimate: boolean) => {
      const caret = caretRef.current;
      const anchor = getAnchor();
      if (!caret || !anchor) return;
      const x = anchor.offsetLeft;
      const y = anchor.offsetTop + (anchor.offsetHeight - caret.offsetHeight) / 2;
      const previous = last.current;
      const samePassage = previous !== null && previous.textKey === textKey;
      const sameLine = samePassage && Math.abs(previous.y - y) < 1;
      const animate =
        allowAnimate &&
        (motion === "flow" ? samePassage : motion === "glide" && sameLine);

      // Set before moving, so a snap is not caught by a running transition.
      caret.dataset.animate = String(animate);
      caret.style.top = `${y}px`;
      caret.style.transform = `translateX(${x}px)`;
      last.current = { y, textKey };
    };
    placeRef.current(true);
  }, [getAnchor, moveKey, textKey, motion]);

  // Rewrapping (a resize) moves characters: follow them without animating.
  // One observer for the caret's life; its first report is the initial size.
  useLayoutEffect(() => {
    const content = caretRef.current?.parentElement;
    if (!content || typeof ResizeObserver === "undefined") return;
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      placeRef.current(false);
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return caretRef;
}
