import { PERFORMANCE_THRESHOLDS } from "../defaults";
import type { PauseSegment } from "../model/session";
import type { SessionClock } from "./sessionClock";

export interface PauseObserverCallbacks {
  onPauseStart?: (elapsedMs: number) => void;
  onAfkStart?: (elapsedMs: number) => void;
  onResume?: (segment: PauseSegment) => void;
}

export type PauseObserver = ReturnType<typeof createPauseObserver>;

/**
 * Turns silence between keys into pause segments: a short hesitation after
 * PAUSE_THRESHOLD_MS, "afk" once it lasts AFK_THRESHOLD_MS.
 */
export function createPauseObserver(
  clock: Pick<SessionClock, "elapsedMs">,
  callbacks: PauseObserverCallbacks = {},
) {
  const getElapsedMs = clock.elapsedMs;
  let pauseTimerID: ReturnType<typeof setTimeout> | null = null;
  let afkTimerID: ReturnType<typeof setTimeout> | null = null;
  let currentSegment: PauseSegment | null = null;
  let segments: PauseSegment[] = [];
  let active = false;

  const clearTimers = () => {
    if (pauseTimerID) clearTimeout(pauseTimerID);
    if (afkTimerID) clearTimeout(afkTimerID);
    pauseTimerID = afkTimerID = null;
  };

  const armTimers = () => {
    clearTimers();
    pauseTimerID = setTimeout(() => {
      currentSegment = {
        startElapsedMs: getElapsedMs(),
        endElapsedMs: null,
        durationMs: null,
        type: "pause",
      };
      callbacks.onPauseStart?.(currentSegment.startElapsedMs);

      afkTimerID = setTimeout(() => {
        if (!currentSegment) return;
        currentSegment.type = "afk";
        callbacks.onAfkStart?.(currentSegment.startElapsedMs);
      }, PERFORMANCE_THRESHOLDS.AFK_THRESHOLD_MS - PERFORMANCE_THRESHOLDS.PAUSE_THRESHOLD_MS);
    }, PERFORMANCE_THRESHOLDS.PAUSE_THRESHOLD_MS);
  };

  const closeSegment = () => {
    if (!currentSegment) return;
    const now = getElapsedMs();
    currentSegment.endElapsedMs = now;
    currentSegment.durationMs = now - currentSegment.startElapsedMs;
    segments.push(currentSegment);
    callbacks.onResume?.(currentSegment);
    currentSegment = null;
  };

  const start = () => {
    active = true;
    segments = [];
    currentSegment = null;
    armTimers();
  };

  const recordActivity = () => {
    if (!active) return;
    closeSegment();
    armTimers();
  };

  const stop = () => {
    active = false;
    clearTimers();
    closeSegment();
    return segments;
  };

  /** Stops without closing the open segment or calling back. */
  const cancel = () => {
    active = false;
    clearTimers();
    currentSegment = null;
  };

  return { start, recordActivity, stop, cancel };
}
