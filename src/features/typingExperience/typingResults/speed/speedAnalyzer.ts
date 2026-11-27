import { clamp } from "../../../../shared/utils";
import type {
  TypingCounters,
  TypingSession,
} from "../../context/TypingContext";
import { PERFORMANCE_THRESHOLDS } from "../../typingDefaults";
import {
  countWordsCompleted,
  findWordEnds,
} from "../../typingUtils/wordCounter";
import {
  DEFAULT_SPEED_METRICS_CONFIG,
  SPEED_METRICS,
  type AccuracyMode,
  type SpeedFormula,
  type SpeedMetricDef,
  type SpeedMetricId,
  type ActiveSpeedMetrics,
  type SpeedMetricsConfig,
  type SpeedUnit,
  type SpeedWindows,
} from "./speedMetrics";

const MIN_GAP_MS = PERFORMANCE_THRESHOLDS.MIN_POINT_GAP_MS;
const CHARS_PER_WORD = PERFORMANCE_THRESHOLDS.CPM_TO_WPM_DIVISOR;

export interface SpeedSample extends TypingCounters {
  elapsedMs: number;
  words: number;
}

export type SpeedValues<K extends SpeedMetricId = SpeedMetricId> = Record<
  K,
  number
>;
export type SpeedPoint<K extends SpeedMetricId = SpeedMetricId> = {
  t: number;
} & SpeedValues<K>;
export interface SpeedAnalysis<
  T extends ActiveSpeedMetrics = ActiveSpeedMetrics,
> {
  visible: T;
  windows: SpeedWindows;
  series: SpeedPoint<T[number]>[]; // for charts
  summary: SpeedValues<T[number]>; // for results on tab or details
}

export const ORIGIN_SAMPLE: SpeedSample = {
  elapsedMs: 0,
  typedChars: 0,
  errorChars: 0,
  backspaces: 0,
  otherKeys: 0,
  textChars: 0,
  correctChars: 0,
  words: 0,
};

const keystrokeOf = (s: SpeedSample) =>
  s.textChars + s.backspaces + s.otherKeys;
const uncorrectedOf = (s: SpeedSample) => s.textChars - s.correctChars;

function unitsBetween(unit: SpeedUnit, from: SpeedSample, to: SpeedSample) {
  switch (unit) {
    case "standardWord":
      return (to.typedChars - from.typedChars) / CHARS_PER_WORD;
    case "realWord":
      return to.words - from.words;
    case "character":
      return to.typedChars - from.typedChars;
    case "keystroke":
      return keystrokeOf(to) - keystrokeOf(from);
  }
}

export function accuracyBetween(
  mode: AccuracyMode,
  from: SpeedSample,
  to: SpeedSample,
): number {
  const typed = to.typedChars - from.typedChars;
  if (mode === "raw" || typed <= 0) return 1;

  const penalty =
    mode === "strict"
      ? to.errorChars - from.errorChars
      : uncorrectedOf(to) - uncorrectedOf(from);
  const accuracy = 1 - Math.max(penalty, 0) / typed;
  return clamp(accuracy, 0, 1);
}

export function speedBetween(
  formula: SpeedFormula,
  from: SpeedSample,
  to: SpeedSample,
): number {
  const time = (to.elapsedMs - from.elapsedMs) / 60000;
  if (time <= 0) return 0;

  const units = Math.max(0, unitsBetween(formula.unit, from, to));
  return (units / time) * accuracyBetween(formula.accuracy, from, to);
}

export function toSamples(session: TypingSession): SpeedSample[] {
  const { timeLine, text } = session.body;
  const wordEnds = text ? findWordEnds(text) : [];
  const samples: SpeedSample[] = [ORIGIN_SAMPLE];

  for (const tick of timeLine) {
    const sample: SpeedSample = {
      elapsedMs: tick.elapsedTimeMs,
      typedChars: tick.typedChars,
      errorChars: tick.errorChars,
      backspaces: tick.backspaces,
      otherKeys: tick.otherKeys,
      textChars: tick.textChars,
      correctChars: tick.correctChars,
      words: countWordsCompleted(wordEnds, tick.textChars),
    };

    const last = samples[samples.length - 1];
    if (samples.length > 1 && sample.elapsedMs - last.elapsedMs < MIN_GAP_MS) {
      samples[samples.length - 1] = sample;
    } else {
      samples.push(sample);
    }
  }

  const { reason, configuration } = session.header;
  const final = samples[samples.length - 1];
  if (reason === "timeEnd" && samples.length > 1) {
    final.elapsedMs = Math.min(final.elapsedMs, configuration.duration * 1000);
  }
  return samples;
}

function nearestEarlierSample(
  samples: SpeedSample[],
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

export function analyzeSpeed<
  const T extends ActiveSpeedMetrics =
    typeof DEFAULT_SPEED_METRICS_CONFIG.visible,
>(
  session: TypingSession,
  config: SpeedMetricsConfig<T> = DEFAULT_SPEED_METRICS_CONFIG as SpeedMetricsConfig<T>,
): SpeedAnalysis<T> {
  type ActiveId = T[number];

  const samples = toSamples(session);
  const rollingMs = config.windows.rollingWindowSec * 1000;
  const burstMs = config.windows.burstWindowSec * 1000;
  const best: Partial<SpeedValues<ActiveId>> = {};
  const series: SpeedPoint<ActiveId>[] = [];

  for (let i = 1; i < samples.length; i++) {
    const to = samples[i];
    const values: Partial<SpeedValues<ActiveId>> = {};

    for (const id of config.visible as readonly ActiveId[]) {
      const def: SpeedMetricDef = SPEED_METRICS[id];
      switch (def.scope) {
        case "cumulative":
          values[id] = speedBetween(def, ORIGIN_SAMPLE, to);
          break;
        case "rolling":
          values[id] = speedBetween(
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
          values[id] = nextBest;
          break;
        }
      }
    }
    series.push({
      t: to.elapsedMs / 1000,
      ...values,
    } as SpeedPoint<ActiveId>);
  }

  const summary: Partial<SpeedValues<ActiveId>> = {};
  const last = series[series.length - 1];
  for (const id of config.visible as readonly ActiveId[])
    summary[id] = last ? last[id] : 0;
  return {
    visible: config.visible,
    windows: {
      rollingWindowSec: config.windows.rollingWindowSec,
      burstWindowSec: config.windows.burstWindowSec,
    },
    series,
    summary: summary as SpeedValues<ActiveId>,
  };
}
