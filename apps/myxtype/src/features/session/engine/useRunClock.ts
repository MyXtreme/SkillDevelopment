import { useEffect, useState } from "react";
import { PERFORMANCE_THRESHOLDS } from "@myx/typing-core";
import { useLatestRef } from "@myx/hooks";

export interface RunClockOptions {
  running: boolean;
  getElapsedMs: () => number;
  /** Called every LOOP_TICK_INTERVAL_MS while running (timeline snapshots). */
  onTick: () => void;
  /** Timed tests end here; null for tests that end on the text. */
  timeLimitMs: number | null;
  onTimeUp: () => void;
}

/**
 * The run's timers: whole elapsed seconds for the display, a periodic tick,
 * and the end of a timed test. All stop when the run stops.
 */
export function useRunClock({
  running,
  getElapsedMs,
  onTick,
  timeLimitMs,
  onTimeUp,
}: RunClockOptions): number {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const latest = useLatestRef({ getElapsedMs, onTick, onTimeUp });

  // Whole seconds, aligned to the run's own clock rather than wall time.
  useEffect(() => {
    if (!running) return;
    let timeoutID: ReturnType<typeof setTimeout>;
    let lastSecond = -1;
    const update = () => {
      const elapsedMs = latest.current.getElapsedMs();
      const second = Math.floor(elapsedMs / 1000);
      if (second !== lastSecond) {
        lastSecond = second;
        setElapsedSeconds(second);
      }
      timeoutID = setTimeout(update, 1000 - (elapsedMs % 1000) + 1);
    };
    update();
    return () => clearTimeout(timeoutID);
  }, [running, latest]);

  // Periodic tick, and the end of a timed test.
  useEffect(() => {
    if (!running) return;
    const tickID = setInterval(
      () => latest.current.onTick(),
      PERFORMANCE_THRESHOLDS.LOOP_TICK_INTERVAL_MS,
    );
    const endID =
      timeLimitMs === null
        ? null
        : setTimeout(
            () => latest.current.onTimeUp(),
            Math.max(0, timeLimitMs - latest.current.getElapsedMs()),
          );
    return () => {
      clearInterval(tickID);
      if (endID !== null) clearTimeout(endID);
    };
  }, [running, timeLimitMs, latest]);

  return elapsedSeconds;
}
