import { useEffect, useRef, useState } from "react";

/**
 * Keeps the caret's line at the top of the window: the text scrolls by whole
 * lines as the caret moves between them. Back at the start, the offset is 0.
 */
export function useAutoScroll(typedTextLength: number) {
  const [lineOffset, setLineOffset] = useState<number>(0);

  const spanRefsMap = useRef<Map<number, HTMLSpanElement | null>>(new Map());

  const setSpanRef = (index: number) => (elem: HTMLSpanElement | null) => {
    if (elem) spanRefsMap.current.set(index, elem);
    else spanRefsMap.current.delete(index);
  };

  useEffect(() => {
    if (typedTextLength === 0) return;

    const firstCharSpan = spanRefsMap.current.get(0);
    const currentCharSpan = spanRefsMap.current.get(typedTextLength);
    if (!currentCharSpan || !firstCharSpan) return;

    const lineTopHeight: number = firstCharSpan.offsetTop;
    const lineHeight: number = parseInt(
      window.getComputedStyle(currentCharSpan).lineHeight,
      10,
    );
    const currentLineIndex = (currentCharSpan.offsetTop - lineTopHeight) / lineHeight;
    // Measured after layout: this effect syncs state with the DOM. React
    // skips the render when the line (and so the offset) did not change.
    setLineOffset(Math.max(0, currentLineIndex * lineHeight));
  }, [typedTextLength]);

  return {
    scrollOffset: typedTextLength === 0 ? 0 : lineOffset,
    setSpanRef,
  };
}
