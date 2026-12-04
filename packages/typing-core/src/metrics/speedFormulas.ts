import { clamp } from "@myx/utils";
import { CHARS_PER_WORD } from "../defaults";
import type { SpeedSample } from "./samples";

export type SpeedUnit =
  | "standardWord" // typed characters / 5
  | "realWord" // words actually completed in the text
  | "character" // typed characters (CPM)
  | "keystroke"; // every physical key, backspace and modifiers included (KPM)

export type AccuracyMode =
  | "raw" // not at all
  | "standard" // only mistakes still in the text (uncorrected)
  | "strict"; // every mistake ever made, even corrected ones

export type SpeedScope =
  | "cumulative" // from the start up to now
  | "rolling" // over the last `rollingWindowSec`
  | "peak"; // the best `burstWindowSec` stretch so far

export type SpeedFormula =
  | { unit: Exclude<SpeedUnit, "keystroke">; accuracy: AccuracyMode }
  // Physical effort: accuracy does not work here, so type forbids it.
  | { unit: "keystroke"; accuracy: "raw" };

export type SpeedMetricDef = SpeedFormula & { scope: SpeedScope };

/** Every speed metric the results know. Order is the series key order. */
export const SPEED_METRICS = {
  // Primary
  wpm: { unit: "standardWord", accuracy: "standard", scope: "cumulative" },
  strictWpm: { unit: "standardWord", accuracy: "strict", scope: "cumulative" },
  realWpm: { unit: "realWord", accuracy: "standard", scope: "cumulative" },
  strictRealWpm: { unit: "realWord", accuracy: "strict", scope: "cumulative" },
  rawWpm: { unit: "standardWord", accuracy: "raw", scope: "cumulative" },
  realRawWpm: { unit: "realWord", accuracy: "raw", scope: "cumulative" },

  // Granular
  cpm: { unit: "character", accuracy: "standard", scope: "cumulative" },
  strictCpm: { unit: "character", accuracy: "strict", scope: "cumulative" },
  rawCpm: { unit: "character", accuracy: "raw", scope: "cumulative" },
  kpm: { unit: "keystroke", accuracy: "raw", scope: "cumulative" },

  // Momentary
  rollingWpm: { unit: "standardWord", accuracy: "standard", scope: "rolling" },
  rollingRawWpm: { unit: "standardWord", accuracy: "raw", scope: "rolling" },
  burstWpm: { unit: "standardWord", accuracy: "raw", scope: "peak" },
} as const satisfies Record<string, SpeedMetricDef>;

export type SpeedMetricId = keyof typeof SPEED_METRICS;
export const SPEED_METRIC_IDS = Object.keys(SPEED_METRICS) as SpeedMetricId[];

export type ActiveSpeedMetrics =
  | readonly [SpeedMetricId]
  | readonly [SpeedMetricId, SpeedMetricId]
  | readonly [SpeedMetricId, SpeedMetricId, SpeedMetricId];

export interface SpeedWindows {
  rollingWindowSec: number;
  burstWindowSec: number;
}

export interface SpeedMetricsConfig<
  T extends ActiveSpeedMetrics = ActiveSpeedMetrics,
> {
  /** What the UI shows, in order. The first entry is the headline number. */
  visible: T;
  windows: SpeedWindows;
}

export const DEFAULT_SPEED_METRICS_CONFIG: SpeedMetricsConfig = {
  visible: ["wpm", "rawWpm"],
  windows: { rollingWindowSec: 5, burstWindowSec: 3 },
} as const satisfies SpeedMetricsConfig;

/** Results settings: today only speed. */
export interface ResultsConfiguration {
  speed: SpeedMetricsConfig;
}

export const DEFAULT_RESULTS_CONFIGURATION: ResultsConfiguration = {
  speed: DEFAULT_SPEED_METRICS_CONFIG,
};

const keystrokeOf = (s: SpeedSample) =>
  s.typedChars + s.backspaces + s.otherKeys;
const uncorrectedOf = (s: SpeedSample) => s.typedChars - s.correctChars;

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

/** 0..1 share of the typed characters that count under `mode`. */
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

/** Units per minute between two samples, scaled by the formula's accuracy. */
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
