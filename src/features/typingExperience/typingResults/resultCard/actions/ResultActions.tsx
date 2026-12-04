import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowRight, RotateCcw, ScrollText, Send } from "lucide-react";
import styles from "./result-actions.module.css";

// Stroke comes from the global --icon-stroke token (see styles/index.css).
const ICON = { size: 20, "aria-hidden": true } as const;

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
 * What to do next, as icon buttons (the name is the label and the tooltip).
 * Centered under the card: session actions, then the ones about this result.
 */
export function ResultActions({
  onRetry,
  onNext,
  onOpenMetrics,
}: ResultActionsProps) {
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
          aria-label="Reset: same text again"
          title="reset"
          onMouseDown={keepFocus}
          onClick={onRetry}
        >
          <RotateCcw {...ICON} />
        </button>
        <button
          type="button"
          className={styles.action}
          data-primary
          aria-label="Next test"
          title="next"
          onMouseDown={keepFocus}
          onClick={onNext}
        >
          <ArrowRight {...ICON} />
        </button>
      </div>

      {onOpenMetrics && (
        <div className={styles.group}>
          <button
            type="button"
            className={styles.action}
            aria-haspopup="dialog"
            aria-label="All metrics"
            title="all metrics"
            onClick={onOpenMetrics}
          >
            <ScrollText {...ICON} />
          </button>
          <span className={styles.shareWrap}>
            <button
              type="button"
              className={styles.action}
              aria-label="Share result"
              title="share"
              onMouseDown={keepFocus}
              onClick={onShare}
            >
              <Send {...ICON} />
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
