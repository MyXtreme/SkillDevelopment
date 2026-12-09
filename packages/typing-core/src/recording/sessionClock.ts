export type SessionClock = ReturnType<typeof createSessionClock>;

/**
 * The run's one source of time, shared by every recording part. Elapsed time
 * comes from performance.now() (monotonic, used by every metric); wall time
 * from Date.now() (only for timestamps). Nothing else in recording/ reads
 * either directly.
 */
export function createSessionClock() {
  let startTime: number | null = null;
  let startWallTime: number | null = null;
  /** Elapsed time frozen at stop; null while running or before the start. */
  let frozenMs: number | null = null;

  const start = () => {
    startTime = performance.now();
    startWallTime = Date.now();
    frozenMs = null;
  };

  const elapsedMs = () => {
    if (frozenMs !== null) return frozenMs;
    return startTime === null ? 0 : performance.now() - startTime;
  };

  /** Freezes elapsed time where the run ended. */
  const stop = () => {
    if (startTime !== null && frozenMs === null) frozenMs = elapsedMs();
  };

  return {
    get running() {
      return startTime !== null && frozenMs === null;
    },
    get startWallTime() {
      return startWallTime;
    },
    start,
    stop,
    elapsedMs,
    wallNow: () => Date.now(),
  };
}
