import { type ReactNode } from "react";
import clsx from "clsx";
import styles from "./custom-scroller.module.css";
import { useCustomScroller } from "./useCustomScroller";

function ArrowUpIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M5.2 11.1Q4.7 11.1 5.1 10.7l4.4-5.3q.5-.6 1 0l4.4 5.3q.4.4-.1.4Z" />
    </svg>
  );
}

function ArrowDownIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="m5.2 8.9q-.5 0-.1.4l4.4 5.3q.5.6 1 0l4.4-5.3q.4-.4-.1-.4Z" />
    </svg>
  );
}

interface CustomScrollerProps {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
  autoScroll?: boolean;
}

export function CustomScroller({
  children,
  className,
  ariaLabel = "Scrollable content",
  autoScroll = false,
}: CustomScrollerProps) {
  const {
    viewportId,
    viewportRef,
    contentRef,
    trackRef,
    thumbRef,
    state,
    handlers,
  } = useCustomScroller({
    autoScroll,
  });

  return (
    <div className={styles.scroller}>
      <div
        id={viewportId}
        ref={viewportRef}
        className={clsx(styles.viewport, className)}
        role="region"
        tabIndex={state.isScrollable ? 0 : -1}
        aria-label={ariaLabel}
        onScroll={handlers.onScroll}
      >
        <div ref={contentRef}>{children}</div>
      </div>

      <div
        className={styles.controls}
        aria-hidden="true"
        data-visible={state.isScrollable}
      >
        <button
          className={styles.arrowButton}
          type="button"
          disabled={!state.canScrollUp}
          tabIndex={-1}
          data-direction="-1"
          {...handlers.arrowButton}
        >
          <ArrowUpIcon />
        </button>

        <div
          className={styles.track}
          ref={trackRef}
          onPointerDown={handlers.onTrackPointerDown}
        >
          <div
            className={styles.thumb}
            ref={thumbRef}
            onPointerDown={handlers.onThumbPointerDown}
            onPointerMove={handlers.onThumbPointerMove}
            onPointerUp={handlers.onThumbPointerUp}
            onPointerCancel={handlers.onThumbPointerUp}
          ></div>
        </div>

        <button
          className={styles.arrowButton}
          type="button"
          disabled={!state.canScrollDown}
          tabIndex={-1}
          data-direction="1"
          {...handlers.arrowButton}
        >
          <ArrowDownIcon />
        </button>
      </div>
    </div>
  );
}
