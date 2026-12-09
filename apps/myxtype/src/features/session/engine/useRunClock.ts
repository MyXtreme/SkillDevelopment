import { useEffect, useState } from "react";
import { useLatestRef } from "@myx/hooks";

export interface RunClockOptions {
  running: boolean;
  /** The recorder's clock, the run's one source of time. */
  getElapsedMs: () => number;
  /** Timed tests end here; null for tests that end on the text. */
  timeLimitMs: number | null;
  onTimeUp: () => void;
}

/**
 * The run's screen timers: whole elapsed seconds for the display and the end
 * of a timed test. Both stop when the run stops. Recording timers (timeline
 * snapshots, pauses) belong to the recorder.
 */
export function useRunClock({
  running,
  getElapsedMs,
  timeLimitMs,
  onTimeUp,
}: RunClockOptions): number {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const latest = useLatestRef({ getElapsedMs, onTimeUp });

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

  // The end of a timed test.
  useEffect(() => {
    if (!running || timeLimitMs === null) return;
    const endID = setTimeout(
      () => latest.current.onTimeUp(),
      Math.max(0, timeLimitMs - latest.current.getElapsedMs()),
    );
    return () => clearTimeout(endID);
  }, [running, timeLimitMs, latest]);

  return elapsedSeconds;
}
