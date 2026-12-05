import { useLayoutEffect, useState } from "react";
import styles from "./start-line-underline.module.css";

interface Geometry {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface StartLineUnderlineProps {
  /** Spans of the live text by text index. */
  getSpan: (index: number) => HTMLElement | null;
  /** The passage: a new one plays the cue again. */
  textKey: string;
  /** Layout inputs that move the starting line (visible lines). */
  layoutKey: string;
  /** Idle, nothing typed yet. Hidden (faded) otherwise. */
  visible: boolean;
}

/**
 * A one-shot cue for the line the test starts on, played when the screen
 * turns idle or a new passage appears. A rounded stroke runs along the
 * line's text right to left: it grows from the right edge to full length,
 * then its tail follows and it is gone. A barely visible sheen crosses the
 * text the same way. Both end at the caret, which blinks and takes over.
 */
export function StartLineUnderline({
  getSpan,
  textKey,
  layoutKey,
  visible,
}: StartLineUnderlineProps) {
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  const [play, setPlay] = useState(0);

  // Coming back to idle (a reset, a new test) plays it again.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPlay((count) => count + 1);
  }

  useLayoutEffect(() => {
    const measure = () => {
      const first = getSpan(0);
      if (!first) return setGeometry(null);
      const lineTop = first.offsetTop;
      let right = first.offsetLeft + first.offsetWidth;
      for (let index = 1; ; index++) {
        const span = getSpan(index);
        if (!span || Math.abs(span.offsetTop - lineTop) > 1) break;
        if (span.textContent?.trim()) right = span.offsetLeft + span.offsetWidth;
      }
      // Measured after layout: syncs state with the DOM.
      setGeometry({
        left: first.offsetLeft,
        top: lineTop,
        width: right - first.offsetLeft,
        height: first.offsetHeight,
      });
    };
    measure();

    const content = getSpan(0)?.parentElement;
    if (!content || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [getSpan, textKey, layoutKey]);

  if (!geometry) return null;
  const { left, top, width, height } = geometry;
  // Remounting per play restarts the animations; each starts and ends empty.
  const key = `${textKey}:${play}`;
  return (
    <>
      <span
        key={`sheen:${key}`}
        className={styles.sheen}
        data-visible={visible}
        aria-hidden="true"
        style={{ left, top, width, height }}
      />
      <span
        key={`stroke:${key}`}
        className={styles.stroke}
        data-visible={visible}
        aria-hidden="true"
        style={{ left, top: top + height, width }}
      />
    </>
  );
}
