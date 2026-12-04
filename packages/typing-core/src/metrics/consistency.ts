import { moments } from "@myx/utils";
import { SPEED_METRICS, speedBetween } from "./speedFormulas";
import type { SpeedSample } from "./samples";

// Intervals shorter than this say nothing about typing rhythm.
const MIN_INTERVAL_MS = 500;

export interface ConsistencyAnalysis {
  score: number; // 0..100, 100 = perfectly steady
  variance: number;
  meanWpm: number; // mean of the momentary (per-tick) net speeds
  peakWpm: number;
  intervals: number; // how many momentary speeds were measured
}

/** How steady the momentary net speed stayed between samples. */
export function analyzeConsistency(
  samples: readonly SpeedSample[],
): ConsistencyAnalysis {
  const momentary: number[] = [];
  for (let i = 1; i < samples.length; i++) {
    const from = samples[i - 1];
    const to = samples[i];
    if (to.elapsedMs - from.elapsedMs < MIN_INTERVAL_MS) continue;
    momentary.push(speedBetween(SPEED_METRICS.wpm, from, to));
  }

  const { count: intervals, mean: meanWpm, variance: spread } =
    moments(momentary);
  const variance = intervals > 1 ? spread : 0;
  const peakWpm = momentary.reduce((peak, wpm) => Math.max(peak, wpm), 0);
  const score =
    meanWpm > 0 ? Math.max(0, 100 * (1 - Math.sqrt(variance) / meanWpm)) : 100;

  return { score, variance, meanWpm, peakWpm, intervals };
}
