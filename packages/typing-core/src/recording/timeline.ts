import { PERFORMANCE_THRESHOLDS } from "../defaults";
import type { TimeLineSnapshot } from "../model/session";
import type { RecordingContext } from "./recordingContext";

export type Timeline = ReturnType<typeof createTimeline>;

/**
 * Snapshots the shared counters every LOOP_TICK_INTERVAL_MS while running,
 * timed by the shared clock.
 */
export function createTimeline(context: RecordingContext) {
  let snapshots: TimeLineSnapshot[] = [];
  let lastElapsedMs = 0;
  let intervalID: ReturnType<typeof setInterval> | null = null;

  const tick = (): TimeLineSnapshot => {
    const elapsedMs = context.clock.elapsedMs();
    const snapshot: TimeLineSnapshot = {
      timeStamp: context.clock.wallNow(),
      elapsedTimeMs: Math.round(elapsedMs),
      deltaTimeMs: elapsedMs - lastElapsedMs,
      ...context.counters,
    };
    lastElapsedMs = elapsedMs;
    snapshots.push(snapshot);
    return snapshot;
  };

  const stop = () => {
    if (intervalID !== null) clearInterval(intervalID);
    intervalID = null;
  };

  /** Starts a fresh timeline; call once the clock has started. */
  const start = () => {
    stop();
    snapshots = [];
    lastElapsedMs = 0;
    intervalID = setInterval(tick, PERFORMANCE_THRESHOLDS.LOOP_TICK_INTERVAL_MS);
  };

  return { start, tick, stop, snapshots: () => snapshots };
}
