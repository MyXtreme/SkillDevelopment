import type { SpeedPoint } from "../speedAnalyzer";
import {
  SPEED_METRIC_IDS,
  SPEED_METRICS,
  type AccuracyMode,
  type SpeedMetricGroup,
  type SpeedMetricId,
} from "../speedMetrics";

import {
  formatTime,
  formatToStringIfEmptyFill,
} from "../../../typingUtils/formatters";

export const MAX_LINES = 3;
const FALLBACK_PRIMARY: SpeedMetricId = "wpm";

export const Y_AXIS_WIDTH = 40;
export const X_AXIS_HEIGHT = 30;
export const PLOT_MARGIN = { top: 8, right: 12, left: 0, bottom: 0 };
const MIN_X_TICK_PX = 56; // a label like "10:01" plus air
const MIN_Y_TICK_PX = 28;

const GROUP_RANK: Record<SpeedMetricGroup, number> = {
  primary: 0,
  granular: 1,
  momentary: 2,
};
const GROUP_LABEL: Record<SpeedMetricGroup, string> = {
  primary: "Primary",
  granular: "Granular",
  momentary: "Momentary",
};
const ACCURACY_RANK: Record<AccuracyMode, number> = {
  standard: 0,
  strict: 1,
  raw: 2,
};

const LINE_COLORS = [
  "var(--color-accent)",
  "var(--color-primary)",
  "var(--color-secondary)",
];

const STROKE_BY_ACCURACY: Record<
  AccuracyMode,
  { dash: string | undefined; cap: "butt" | "round" }
> = {
  standard: { dash: undefined, cap: "butt" },
  raw: { dash: "7 5", cap: "butt" },
  strict: { dash: "0.1 5", cap: "round" },
};

// ---------------------------------------------------------------------------
// Selection rules
// ---------------------------------------------------------------------------

export const isPrimary = (id: SpeedMetricId) =>
  SPEED_METRICS[id].group === "primary";

/** At most MAX_LINES, no duplicates, and always at least one primary metric. */
export function normalizeSelection(
  ids: readonly SpeedMetricId[],
): SpeedMetricId[] {
  const unique = [...new Set(ids)];
  const picked = unique.slice(0, MAX_LINES);
  if (picked.some(isPrimary)) return picked;

  const primary = unique.find(isPrimary) ?? FALLBACK_PRIMARY;
  return [...picked.slice(0, MAX_LINES - 1), primary];
}

export function getToggleState(
  selection: readonly SpeedMetricId[],
  id: SpeedMetricId,
) {
  const active = selection.includes(id);
  if (active) {
    const lastPrimary =
      isPrimary(id) && selection.filter(isPrimary).length === 1;
    return { active, disabled: lastPrimary };
  }
  return { active, disabled: selection.length >= MAX_LINES };
}

/** Returns the same array when the change is not allowed. */
export function toggleSelection(
  selection: SpeedMetricId[],
  id: SpeedMetricId,
): SpeedMetricId[] {
  const { active, disabled } = getToggleState(selection, id);
  if (disabled) return selection;
  return active
    ? selection.filter((other) => other !== id)
    : [...selection, id];
}

// ---------------------------------------------------------------------------
// Lines
// ---------------------------------------------------------------------------

export interface PlannedLine {
  id: SpeedMetricId;
  label: string;
  color: string;
  strokeWidth: number;
  strokeDasharray: string | undefined;
  strokeLinecap: "butt" | "round";
  filled: boolean;
  removable: boolean;
}

/**
 * Orders the selection (group first, then the order it was chosen in), gives
 * each line its color by rank and its stroke by accuracy mode, and picks the
 * ONE cumulative line that gets the gradient: best group, then standard >
 * strict > raw, then whichever comes first.
 */
export function planLines(selection: readonly SpeedMetricId[]): PlannedLine[] {
  const ordered = [...selection].sort(
    (a, b) =>
      GROUP_RANK[SPEED_METRICS[a].group] - GROUP_RANK[SPEED_METRICS[b].group] ||
      selection.indexOf(a) - selection.indexOf(b),
  );

  const fillId = ordered
    .filter((id) => SPEED_METRICS[id].scope === "cumulative")
    .sort(
      (a, b) =>
        GROUP_RANK[SPEED_METRICS[a].group] -
          GROUP_RANK[SPEED_METRICS[b].group] ||
        ACCURACY_RANK[SPEED_METRICS[a].accuracy] -
          ACCURACY_RANK[SPEED_METRICS[b].accuracy] ||
        ordered.indexOf(a) - ordered.indexOf(b),
    )[0];

  return ordered.map((id, rank) => {
    const stroke = STROKE_BY_ACCURACY[SPEED_METRICS[id].accuracy];
    return {
      id,
      label: SPEED_METRICS[id].label,
      color: LINE_COLORS[rank],
      strokeWidth: 2,
      strokeDasharray: stroke.dash,
      strokeLinecap: stroke.cap,
      filled: id === fillId,
      removable: !getToggleState(selection, id).disabled,
    };
  });
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

export interface PickerItem {
  id: SpeedMetricId;
  label: string;
  active: boolean;
  disabled: boolean;
  line: PlannedLine | null;
}

export interface PickerGroup {
  group: SpeedMetricGroup;
  label: string;
  items: PickerItem[];
}

export interface TooltipModel {
  time: string;
  rows: { id: SpeedMetricId; color: string; value: string }[];
}

export interface PlotSize {
  width: number;
  height: number;
}

export interface SpeedGraphModel {
  lines: PlannedLine[]; // rank order for color
  drawOrder: PlannedLine[]; // reverse rank, so the first line sits on top
  fillLine: PlannedLine | null;
  picker: PickerGroup[];
  pickerSummary: string;
  x: number;
  y: number;
  tooltipFor: (point: SpeedPoint) => TooltipModel;
}

const GROUPS = Object.keys(GROUP_RANK) as SpeedMetricGroup[];

interface ModelInput {
  series: readonly SpeedPoint[];
  selection: SpeedMetricId[];
  plotSize: PlotSize;
}

export function buildSpeedGraphModel({
  selection,
}: ModelInput): SpeedGraphModel {
  const lines = planLines(selection);

  const picker = GROUPS.map((group) => ({
    group,
    label: GROUP_LABEL[group],
    items: SPEED_METRIC_IDS.filter(
      (id) => SPEED_METRICS[id].group === group,
    ).map((id) => ({
      id,
      label: SPEED_METRICS[id].label,
      ...getToggleState(selection, id),
      line: lines.find((line) => line.id === id) ?? null,
    })),
  }));

  return {
    lines,
    drawOrder: [...lines].reverse(),
    fillLine: lines.find((line) => line.filled) ?? null,
    picker,
    pickerSummary: `metrics ${lines.length}/${MAX_LINES}`,
    x: MIN_X_TICK_PX,
    y: MIN_Y_TICK_PX,
    tooltipFor: (point) => ({
      time: formatTime(point.t),
      rows: lines.map((line) => ({
        id: line.id,
        color: line.color,
        value: formatToStringIfEmptyFill(point[line.id]),
      })),
    }),
  };
}
