import type { TypingAnalysis } from "@myx/typing-core";
import {
  formatDuration,
  formatPercent,
  formatPercentOf100,
  formatWhole,
} from "@myx/utils";
import { MISTAKE_META } from "../presentation/mistakeMeta";

export interface MetricStat {
  id: string;
  label: string | ((a: TypingAnalysis) => string);
  value: (a: TypingAnalysis) => number | string | undefined;
  format?: (value: number) => string; // default: whole number
  hint?: string;
}

export interface MetricGroup {
  id: string;
  title: string;
  /** The group's headline, shown large next to its title. */
  lead: MetricStat;
  stats: readonly MetricStat[];
}

const whole = formatWhole;
const percent = formatPercent;
const percentOf100 = formatPercentOf100;
const seconds = formatDuration;

/**
 * Everything below the hero pair, grouped for the metrics sheet. Add an entry
 * here and it appears in the sheet; nothing else needs to change.
 */
export const METRIC_GROUPS: readonly MetricGroup[] = [
  {
    id: "speed",
    title: "Speed",
    lead: { id: "wpm", label: "WPM", value: (a) => a.speed.summary.wpm },
    stats: [
      { id: "raw", label: "Raw", value: (a) => a.speed.summary.rawWpm },
      {
        id: "strict",
        label: "Strict",
        value: (a) => a.speed.summary.strictWpm,
        hint: "every mistake counted, even fixed ones",
      },
      {
        id: "real",
        label: "Real words",
        value: (a) => a.speed.summary.realWpm,
        hint: "words actually completed, not characters / 5",
      },
      { id: "cpm", label: "CPM", value: (a) => a.speed.summary.cpm },
      {
        id: "kpm",
        label: "KPM",
        value: (a) => a.speed.summary.kpm,
        hint: "every key press, backspace included",
      },
      {
        id: "burst",
        label: (a) => `Burst ${a.speed.windows.burstWindowSec}s`,
        value: (a) => a.speed.summary.burstWpm,
        hint: "your fastest stretch",
      },
      {
        id: "lost",
        label: "Lost to errors",
        value: (a) => a.derived.uncorrectedCostWpm,
        format: (v) => `−${whole(v)}`,
        hint: "raw − net: speed lost to mistakes left in the text",
      },
      {
        id: "hidden",
        label: "Spent fixing",
        value: (a) => a.derived.correctedCostWpm,
        format: (v) => `−${whole(v)}`,
        hint: "net − strict: speed spent on mistakes you corrected",
      },
    ],
  },
  {
    id: "accuracy",
    title: "Accuracy",
    lead: {
      id: "acc",
      label: "ACC",
      value: (a) => a.accuracy.standard,
      format: percentOf100,
    },
    stats: [
      {
        id: "strictAcc",
        label: "Strict",
        value: (a) => a.accuracy.strict,
        format: percentOf100,
        hint: "share of keys that were never wrong",
      },
      { id: "errors", label: "Errors", value: (a) => a.accuracy.errors.total },
      {
        id: "corrected",
        label: "Corrected",
        value: (a) => a.accuracy.errors.corrected,
      },
      {
        id: "uncorrected",
        label: "Left in",
        value: (a) => a.accuracy.errors.uncorrected,
      },
      {
        id: "correctionRate",
        label: "Backspace rate",
        value: (a) => a.derived.correctionRate,
        format: percent,
        hint: "backspaces per typed character",
      },
      {
        id: "efficiency",
        label: "Key efficiency",
        value: (a) => a.derived.keystrokeEfficiency,
        format: percent,
        hint: "typed characters among all key presses",
      },
      {
        id: "topMistake",
        label: "Most common",
        value: (a) => {
          const top = [...a.accuracy.breakdown.tallies].sort(
            (x, y) => y.units - x.units,
          )[0];
          return top ? MISTAKE_META[top.type].label : "none";
        },
      },
    ],
  },
  {
    id: "rhythm",
    title: "Rhythm & time",
    lead: {
      id: "consistency",
      label: "Consistency",
      value: (a) => a.consistency.score,
      format: percentOf100,
      hint: "how even your speed stayed through the test",
    },
    stats: [
      {
        id: "duration",
        label: "Duration",
        value: (a) => a.progress.durationMs,
        format: seconds,
      },
      {
        id: "afk",
        label: "AFK",
        value: (a) => a.engagement.afkMs,
        format: seconds,
        hint: "time away from the keyboard",
      },
      {
        id: "mean",
        label: "Mean WPM",
        value: (a) => a.consistency.meanWpm,
        hint: "mean of the per-second speeds",
      },
      { id: "peak", label: "Peak WPM", value: (a) => a.consistency.peakWpm },
      {
        id: "pauses",
        label: "Pauses",
        value: (a) => a.engagement.pauseCount,
      },
      {
        id: "pauseTime",
        label: "Pause time",
        value: (a) => a.engagement.pauseMs,
        format: seconds,
      },
      {
        id: "averagePause",
        label: "Avg pause",
        value: (a) => a.engagement.averagePauseMs,
        format: seconds,
      },
      {
        id: "active",
        label: "Active",
        value: (a) => a.derived.activeShare,
        format: percent,
        hint: "share of the test not spent paused or away",
      },
      {
        id: "steady",
        label: "Steady",
        value: (a) => a.rhythm.shareByType.steady,
        format: percent,
        hint: "share of the test typed at an even pace",
      },
    ],
  },
];

export interface FormattedStat {
  id: string;
  label: string;
  value: string;
  hint?: string;
}

export interface FormattedGroup {
  id: string;
  title: string;
  lead: FormattedStat;
  stats: FormattedStat[];
}

export function formatMetric(
  stat: MetricStat,
  analysis: TypingAnalysis,
): FormattedStat {
  const label =
    typeof stat.label === "function" ? stat.label(analysis) : stat.label;
  const raw = stat.value(analysis);
  const value =
    raw === undefined || (typeof raw === "number" && !Number.isFinite(raw))
      ? "–"
      : typeof raw === "string"
        ? raw
        : (stat.format ?? whole)(raw);
  return { id: stat.id, label, value, hint: stat.hint };
}

/** Every group with its numbers ready to show. */
export const formatMetricGroups = (analysis: TypingAnalysis): FormattedGroup[] =>
  METRIC_GROUPS.map((group) => ({
    id: group.id,
    title: group.title,
    lead: formatMetric(group.lead, analysis),
    stats: group.stats.map((stat) => formatMetric(stat, analysis)),
  }));
