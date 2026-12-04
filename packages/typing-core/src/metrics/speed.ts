import {
  SPEED_METRIC_IDS,
  SPEED_METRICS,
  speedBetween,
  type SpeedMetricDef,
  type SpeedMetricId,
  type SpeedWindows,
} from "./speedFormulas";
import { ORIGIN_SAMPLE, type SpeedSample } from "./samples";

export type SpeedValues<K extends SpeedMetricId = SpeedMetricId> = Record<
  K,
  number
>;
export type SpeedPoint<K extends SpeedMetricId = SpeedMetricId> = {
  t: number;
} & SpeedValues<K>;

export interface SpeedResult {
  series: SpeedPoint[]; // every metric at every sample, for charts
  summary: SpeedValues; // every metric at the end, for tabs and storage
}

/** The sample nearest `targetMs` among those before `beforeIndex`. */
function nearestEarlierSample(
  samples: readonly SpeedSample[],
  beforeIndex: number,
  targetMs: number,
): SpeedSample {
  const maxIndex = beforeIndex - 1;
  if (targetMs <= 0) return samples[0];

  let low = 0;
  let high = maxIndex;
  while (low < high) {
    const mid = (low + high + 1) >>> 1;
    if (samples[mid].elapsedMs <= targetMs) low = mid;
    else high = mid - 1;
  }
  const next = samples[low + 1];
  const useNext =
    low < maxIndex &&
    next.elapsedMs - targetMs < targetMs - samples[low].elapsedMs;
  return useNext ? next : samples[low];
}

/**
 * Every metric at every sample. All are computed whatever is displayed:
 * stored metrics need the complete set; which ones show is a UI choice.
 */
export function analyzeSpeed(
  samples: readonly SpeedSample[],
  windows: SpeedWindows,
): SpeedResult {
  const rollingMs = windows.rollingWindowSec * 1000;
  const burstMs = windows.burstWindowSec * 1000;
  const best: Partial<SpeedValues> = {};
  const series: SpeedPoint[] = [];

  for (let i = 1; i < samples.length; i++) {
    const to = samples[i];
    // Every id is assigned below, so the point is complete when the loop ends.
    const point = { t: to.elapsedMs / 1000 } as SpeedPoint;

    for (const id of SPEED_METRIC_IDS) {
      const def: SpeedMetricDef = SPEED_METRICS[id];
      switch (def.scope) {
        case "cumulative":
          point[id] = speedBetween(def, ORIGIN_SAMPLE, to);
          break;
        case "rolling":
          point[id] = speedBetween(
            def,
            nearestEarlierSample(samples, i, to.elapsedMs - rollingMs),
            to,
          );
          break;
        case "peak": {
          const momentary = speedBetween(
            def,
            nearestEarlierSample(samples, i, to.elapsedMs - burstMs),
            to,
          );
          const nextBest = Math.max(best[id] ?? 0, momentary);
          best[id] = nextBest;
          point[id] = nextBest;
          break;
        }
      }
    }
    series.push(point);
  }

  const last = series[series.length - 1];
  const summary = {} as SpeedValues;
  for (const id of SPEED_METRIC_IDS) summary[id] = last ? last[id] : 0;

  return { series, summary };
}
