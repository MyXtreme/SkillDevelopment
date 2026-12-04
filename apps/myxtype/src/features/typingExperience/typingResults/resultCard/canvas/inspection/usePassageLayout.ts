import { useCallback, useEffect, useRef, type RefObject } from "react";
import { useResultActions, useResultSync } from "../../ResultSyncContext";

const PULSE_MS = 900;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Top of an element inside the scroll container's content. */
function topWithin(container: HTMLElement, element: HTMLElement) {
  return (
    element.getBoundingClientRect().top -
    container.getBoundingClientRect().top +
    container.scrollTop
  );
}

/**
 * Keeps the passage and the minimap in step: reports which characters are
 * on screen, scrolls to what the minimap asks for (with a pulse on the word
 * when the request came from a click in Graph mode), and follows the replay
 * caret.
 */
export function usePassageLayout(
  scrollRef: RefObject<HTMLDivElement | null>,
  options: { pulseClass: string; caretIndex: number | null },
) {
  const { setViewport } = useResultActions();
  const inspectTarget = useResultSync((state) => state.inspectTarget);
  const scrollRequest = useResultSync((state) => state.scrollRequest);
  const handledTarget = useRef(0);
  const handledScroll = useRef(0);

  const charAt = (container: HTMLElement, index: number) =>
    container.querySelector<HTMLElement>(`[data-index="${index}"]`);

  const reportViewport = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const chars = container.querySelectorAll<HTMLElement>("[data-index]");
    if (chars.length === 0) return;

    const top = container.scrollTop;
    const bottom = top + container.clientHeight;
    const boxTop = container.getBoundingClientRect().top;
    const position = (i: number) => {
      const rect = chars[i].getBoundingClientRect();
      return { top: rect.top - boxTop + top, bottom: rect.bottom - boxTop + top };
    };

    // Characters are in reading order, so their rows only go down.
    let low = 0;
    let high = chars.length - 1;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (position(mid).bottom <= top + 1) low = mid + 1;
      else high = mid;
    }
    const first = low;
    high = chars.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >>> 1;
      if (position(mid).top < bottom - 1) low = mid;
      else high = mid - 1;
    }

    setViewport({
      firstChar: Number(chars[first].dataset.index),
      lastChar: Number(chars[low].dataset.index),
    });
  }, [scrollRef, setViewport]);

  // Re-measure when the passage reflows.
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => reportViewport());
    observer.observe(container);
    if (container.firstElementChild) {
      observer.observe(container.firstElementChild);
    }
    return () => {
      observer.disconnect();
      setViewport(null);
    };
  }, [scrollRef, reportViewport, setViewport]);

  const scrollToChar = useCallback(
    (index: number, behavior: ScrollBehavior) => {
      const container = scrollRef.current;
      const char = container && charAt(container, index);
      if (!container || !char) return null;
      container.scrollTo({
        top: topWithin(container, char) - container.clientHeight / 2,
        behavior: prefersReducedMotion() ? "auto" : behavior,
      });
      return char;
    },
    [scrollRef],
  );

  // Minimap click from Graph mode: center the word and pulse it.
  useEffect(() => {
    if (!inspectTarget || inspectTarget.nonce === handledTarget.current) return;
    handledTarget.current = inspectTarget.nonce;
    const char = scrollToChar(inspectTarget.charIndex, "smooth");
    const word = char?.closest<HTMLElement>("[data-word]");
    if (!word) return;
    word.classList.remove(options.pulseClass);
    void word.offsetWidth; // restart the animation
    word.classList.add(options.pulseClass);
    const timer = window.setTimeout(
      () => word.classList.remove(options.pulseClass),
      PULSE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [inspectTarget, scrollToChar, options.pulseClass]);

  // Minimap drag/keys in Inspection.
  useEffect(() => {
    if (!scrollRequest || scrollRequest.nonce === handledScroll.current) return;
    handledScroll.current = scrollRequest.nonce;
    scrollToChar(scrollRequest.charIndex, "auto");
  }, [scrollRequest, scrollToChar]);

  // Replay: keep the caret's line on screen.
  const { caretIndex } = options;
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || caretIndex === null) return;
    const caret = container.querySelector<HTMLElement>("[data-caret]");
    if (!caret) return;
    const top = topWithin(container, caret);
    const line = caret.offsetHeight || 32;
    const view = container.scrollTop;
    if (top < view || top + line > view + container.clientHeight) {
      container.scrollTop = top - line;
    }
  }, [scrollRef, caretIndex]);

  return { onScroll: reportViewport };
}
