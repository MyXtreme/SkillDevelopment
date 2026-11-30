import type { TypingAnalysis } from "../../analyzer";
import { MISTAKE_META } from "../../accuracy/mistakeMeta";
import type { DetailTab } from "../resultSyncStore";

export const DRAWER_ID = "rc-drawer";

export interface DrawerStat {
  id: string;
  label: string | ((a: TypingAnalysis) => string);
  value: (a: TypingAnalysis) => number | string | undefined;
  format?: (value: number) => string; // default: whole number
  hint?: string;
}

const whole = (value: number) => String(Math.round(value));
const percent = (value: number) => `${Math.round(value * 100)}%`;
const percentOf100 = (value: number) => `${Math.round(value)}%`;
const seconds = (ms: number) =>
  ms < 10000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms / 1000)}s`;

/**
 * What each pulled tab shows. Add an entry here and it appears in the drawer;
 * nothing else needs to change.
 */
export const DRAWER_STATS: Record<DetailTab, readonly DrawerStat[]> = {
  speed: [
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
  accuracy: [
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
  consistency: [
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
};

export function formatDrawerStat(stat: DrawerStat, analysis: TypingAnalysis) {
  const label =
    typeof stat.label === "function" ? stat.label(analysis) : stat.label;
  const raw = stat.value(analysis);
  const value =
    raw === undefined || (typeof raw === "number" && !Number.isFinite(raw))
      ? "–"
      : typeof raw === "string"
        ? raw
        : (stat.format ?? whole)(raw);
  return { label, value };
}

export { seconds as formatDrawerSeconds };
