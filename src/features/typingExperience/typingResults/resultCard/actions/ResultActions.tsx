import { useEffect, useRef, useState, type MouseEvent } from "react";
import styles from "./result-actions.module.css";

const NOTICE_MS = 2200;

interface ResultActionsProps {
  onRetry: () => void;
  onNext: () => void;
  /** Omitted when there are no results to show (the error state). */
  onOpenMetrics?: () => void;
}

// Keeps focus where it was, so a click does not leave a stray focus ring.
const keepFocus = (event: MouseEvent) => event.preventDefault();

/**
 * What to do next. Text for now; icons come later. The session actions sit
 * left, the ones about this result sit right.
 */
export function ResultActions({ onRetry, onNext, onOpenMetrics }: ResultActionsProps) {
  const [notice, setNotice] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onShare = () => {
    window.clearTimeout(timer.current);
    setNotice(true);
    timer.current = window.setTimeout(() => setNotice(false), NOTICE_MS);
  };

  return (
    <div className={styles.bar} role="group" aria-label="Next actions">
      <div className={styles.group}>
        <button
          type="button"
          className={styles.action}
          onMouseDown={keepFocus}
          onClick={onRetry}
        >
          reset
        </button>
        <button
          type="button"
          className={styles.action}
          data-primary
          onMouseDown={keepFocus}
          onClick={onNext}
        >
          next
        </button>
      </div>

      {onOpenMetrics && (
        <div className={styles.group}>
          <button
            type="button"
            className={styles.action}
            aria-haspopup="dialog"
            onClick={onOpenMetrics}
          >
            all metrics
          </button>
          <span className={styles.shareWrap}>
            <button
              type="button"
              className={styles.action}
              onMouseDown={keepFocus}
              onClick={onShare}
            >
              share
            </button>
            <span className={styles.notice} data-show={notice} role="status">
              {notice ? "Shareable result card: coming soon" : ""}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
