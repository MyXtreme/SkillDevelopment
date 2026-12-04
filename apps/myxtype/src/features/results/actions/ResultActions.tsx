import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowRight, RotateCcw, Send } from "lucide-react";
import { IconButton } from "@myx/ui";
import { ScrollTextIcon } from "./ScrollTextIcon";
import styles from "./result-actions.module.css";

// Stroke comes from the global --icon-stroke token (see @myx/ui styles).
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
        <IconButton
          variant="bare"
          className={styles.action}
          label="Reset: same text again"
          title="reset"
          motion="spin-ccw"
          onMouseDown={keepFocus}
          onClick={onRetry}
        >
          <RotateCcw {...ICON} />
        </IconButton>
        <IconButton
          variant="bare"
          className={styles.action}
          data-primary
          label="Next test"
          title="next"
          motion="nudge-right"
          onMouseDown={keepFocus}
          onClick={onNext}
        >
          <ArrowRight {...ICON} />
        </IconButton>
      </div>

      {onOpenMetrics && (
        <div className={styles.group}>
          <IconButton
            variant="bare"
            className={styles.action}
            aria-haspopup="dialog"
            label="All metrics"
            title="all metrics"
            motion="unroll"
            onClick={onOpenMetrics}
          >
            <ScrollTextIcon size={ICON.size} />
          </IconButton>
          <span className={styles.shareWrap}>
            <IconButton
              variant="bare"
              className={styles.action}
              label="Share result"
              title="share"
              motion="nudge-up-right"
              pressMotion="fly"
              onMouseDown={keepFocus}
              onClick={onShare}
            >
              <Send {...ICON} />
            </IconButton>
            <span className={styles.notice} data-show={notice} role="status">
              {notice ? "Shareable result card: coming soon" : ""}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
