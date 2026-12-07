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
 * Smooth motion is a short transform transition (CSS), fast enough to never
 * trail the typist. Moving to another line always snaps: a diagonal sweep
 * across the whole line would read as lag. The position is written straight
 * to the element, so typing does not re-render for it.
 */
export function useCaretPosition({
  getAnchor,
  moveKey,
  textKey,
  motion,
}: CaretPositionOptions) {
  const caretRef = useRef<HTMLSpanElement>(null);
  const last = useRef<{ y: number; textKey: string } | null>(null);
  const placeRef = useRef<(allowGlide: boolean) => void>(() => {});

  useLayoutEffect(() => {
    placeRef.current = (allowGlide: boolean) => {
      const caret = caretRef.current;
      const anchor = getAnchor();
      if (!caret || !anchor) return;
      const x = anchor.offsetLeft;
      const y = anchor.offsetTop + (anchor.offsetHeight - caret.offsetHeight) / 2;
      const previous = last.current;
      const glide =
        allowGlide &&
        motion === "smooth" &&
        previous !== null &&
        previous.textKey === textKey &&
        Math.abs(previous.y - y) < 1;

      caret.dataset.glide = String(glide);
      caret.style.transform = `translate(${x}px, ${y}px)`;
      last.current = { y, textKey };
    };
    placeRef.current(true);
  }, [getAnchor, moveKey, textKey, motion]);

  // Rewrapping (a resize) moves characters: follow them without gliding.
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
