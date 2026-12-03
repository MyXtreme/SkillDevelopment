import { useEffect, useMemo, useRef, useState } from "react";
import type { ReplayFrame } from "../../../analyzer";

export type ReplayRate = 1 | 2 | 4;
const RATES: ReplayRate[] = [1, 2, 4];

/** Last frame at or before a time, -1 before the first key. */
function frameAt(frames: readonly ReplayFrame[], elapsedMs: number): number {
  let low = 0;
  let high = frames.length - 1;
  let found = -1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    if (frames[mid].elapsedMs <= elapsedMs) {
      found = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return found;
}

export interface ReplayPlayer {
  /** True while the replay owns the passage (playing or scrubbed). */
  engaged: boolean;
  playing: boolean;
  elapsedMs: number;
  totalMs: number;
  frameIndex: number;
  rate: ReplayRate;
  toggle(): void;
  restart(): void;
  seek(ms: number): void;
  cycleRate(): void;
  exit(): void;
}

/**
 * A clock over the recorded key frames. One animation frame loop while
 * playing, instead of a timer per key.
 */
export function useReplayPlayer(frames: readonly ReplayFrame[]): ReplayPlayer {
  const totalMs = frames.length > 0 ? frames[frames.length - 1].elapsedMs : 0;
  const [elapsedMs, setElapsedMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [rate, setRate] = useState<ReplayRate>(1);
  const elapsedRef = useRef(0);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const next = Math.min(totalMs, elapsedRef.current + (now - last) * rate);
      last = now;
      elapsedRef.current = next;
      setElapsedMs(next);
      if (next >= totalMs) {
        // Finished: hand the passage back to the annotated view.
        setPlaying(false);
        setEngaged(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, rate, totalMs]);

  const frameIndex = useMemo(
    () => frameAt(frames, elapsedMs),
    [frames, elapsedMs],
  );

  const jump = (ms: number) => {
    const clamped = Math.max(0, Math.min(totalMs, ms));
    elapsedRef.current = clamped;
    setElapsedMs(clamped);
  };

  return {
    engaged,
    playing,
    elapsedMs,
    totalMs,
    frameIndex,
    rate,
    toggle: () => {
      if (playing) {
        setPlaying(false);
        return;
      }
      if (!engaged || elapsedRef.current >= totalMs) jump(0);
      setEngaged(true);
      setPlaying(true);
    },
    restart: () => {
      jump(0);
      setEngaged(true);
      setPlaying(true);
    },
    seek: (ms) => {
      jump(ms);
      setEngaged(true);
    },
    cycleRate: () =>
      setRate((current) => RATES[(RATES.indexOf(current) + 1) % RATES.length]),
    exit: () => {
      setPlaying(false);
      setEngaged(false);
      jump(0);
    },
  };
}
