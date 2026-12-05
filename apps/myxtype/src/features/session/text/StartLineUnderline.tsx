import { useEffect, useLayoutEffect, useState } from "react";
import { useWindowListener } from "@myx/hooks";
import styles from "./start-line-underline.module.css";

/** Idle this long and the underline draws itself again. */
const REPLAY_AFTER_MS = 8000;

interface Geometry {
  left: number;
  top: number;
  width: number;
}

interface StartLineUnderlineProps {
  /** Spans of the live text by text index. */
  getSpan: (index: number) => HTMLElement | null;
  /** The passage: a new one redraws the line. */
  textKey: string;
  /** Layout inputs that move the starting line (visible lines). */
  layoutKey: string;
  /** Idle, nothing typed yet. Hidden (faded) otherwise. */
  visible: boolean;
}

/**
 * A dimmed rule under the line the test starts on. It draws in left to
 * right, a quick glint of light runs along it, then it rests. It plays when
 * a passage appears and again after a while idle; never during a test.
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
        top: lineTop + first.offsetHeight,
        width: right - first.offsetLeft,
      });
    };
    measure();

    const content = getSpan(0)?.parentElement;
    if (!content || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [getSpan, textKey, layoutKey]);

  // Idle replay: restarts after every play and every key press.
  const [activity, setActivity] = useState(0);
  useWindowListener("keydown", () => {
    if (visible) setActivity((count) => count + 1);
  });
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible") setPlay((count) => count + 1);
      else setActivity((count) => count + 1);
    }, REPLAY_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [visible, play, activity]);

  if (!geometry) return null;
  return (
    <span
      className={styles.track}
      data-visible={visible}
      aria-hidden="true"
      style={{ left: geometry.left, top: geometry.top, width: geometry.width }}
    >
      <span key={`${textKey}:${play}`} className={styles.line} />
    </span>
  );
}
