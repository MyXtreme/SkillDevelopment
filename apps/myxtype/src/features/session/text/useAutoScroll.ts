import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Keeps the caret's line at a fixed row: the text scrolls by whole lines as
 * the caret moves between them. Back at the start, the offset is 0.
 * `caretIndex` is the text index the caret sits before; spans are registered
 * by text index (the end of the text has its own empty span). Extras can
 * wrap a word onto the next line, so their count is watched too.
 */
export function useAutoScroll(caretIndex: number, caretExtras = 0) {
  const [lineOffset, setLineOffset] = useState<number>(0);

  const spanRefsMap = useRef<Map<number, HTMLSpanElement | null>>(new Map());

  const setSpanRef = (index: number) => (elem: HTMLSpanElement | null) => {
    if (elem) spanRefsMap.current.set(index, elem);
    else spanRefsMap.current.delete(index);
  };

  const getSpan = useCallback(
    (index: number) => spanRefsMap.current.get(index) ?? null,
    [],
  );

  useEffect(() => {
    if (caretIndex === 0) return;

    const firstCharSpan = spanRefsMap.current.get(0);
    const currentCharSpan = spanRefsMap.current.get(caretIndex);
    if (!currentCharSpan || !firstCharSpan) return;

    const lineTopHeight: number = firstCharSpan.offsetTop;
    const lineHeight: number = parseInt(
      window.getComputedStyle(currentCharSpan).lineHeight,
      10,
    );
    const currentLineIndex = Math.round(
      (currentCharSpan.offsetTop - lineTopHeight) / lineHeight,
    );
    // Measured after layout: this effect syncs state with the DOM. React
    // skips the render when the line (and so the offset) did not change.
    setLineOffset(Math.max(0, currentLineIndex * lineHeight));
  }, [caretIndex, caretExtras]);

  return {
    scrollOffset: caretIndex === 0 ? 0 : lineOffset,
    setSpanRef,
    getSpan,
  };
}
