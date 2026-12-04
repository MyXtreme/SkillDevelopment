import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowRight, RotateCcw, Send } from "lucide-react";
import { IconSlot } from "../../../../../hooks/iconMotion/IconSlot";
import { useIconMotion } from "../../../../../hooks/iconMotion/useIconMotion";
import { ScrollTextIcon } from "./ScrollTextIcon";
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
  const resetMotion = useIconMotion("spin-ccw");
  const nextMotion = useIconMotion("nudge-right");
  const metricsMotion = useIconMotion("unroll");
  const shareMotion = useIconMotion("nudge-up-right", "fly");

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
          {...resetMotion}
          onMouseDown={keepFocus}
          onClick={onRetry}
        >
          <IconSlot>
            <RotateCcw {...ICON} />
          </IconSlot>
        </button>
        <button
          type="button"
          className={styles.action}
          data-primary
          aria-label="Next test"
          title="next"
          {...nextMotion}
          onMouseDown={keepFocus}
          onClick={onNext}
        >
          <IconSlot>
            <ArrowRight {...ICON} />
          </IconSlot>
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
            {...metricsMotion}
            onClick={onOpenMetrics}
          >
            <IconSlot>
              <ScrollTextIcon size={ICON.size} />
            </IconSlot>
          </button>
          <span className={styles.shareWrap}>
            <button
              type="button"
              className={styles.action}
              aria-label="Share result"
              title="share"
              {...shareMotion}
              onMouseDown={keepFocus}
              onClick={onShare}
            >
              <IconSlot>
                <Send {...ICON} />
              </IconSlot>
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
