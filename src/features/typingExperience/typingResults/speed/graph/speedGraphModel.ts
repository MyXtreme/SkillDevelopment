import { curveCatmullRom, type CurveFactory } from "d3-shape";
import type { SpeedPoint } from "../speedAnalyzer";
import {
  SPEED_METRIC_IDS,
  SPEED_METRICS,
  type AccuracyMode,
  type SpeedMetricGroup,
  type SpeedMetricId,
} from "../speedMetrics";

import { clamp } from "../../../../../shared/utils";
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

/** "first": ticks start at the first sample (1, 11, 21...). "zero": 0, 10, 20... */
const TIME_AXIS_ANCHOR: "first" | "zero" = "first";
const TIME_STEPS = [
  1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 300, 600, 900, 1800, 3600,
];
const VALUE_STEPS = [0, 1, 2, 3, 4, 5, 6].flatMap((power) =>
  [1, 2, 5].map((mantissa) => mantissa * 10 ** power),
);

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
// Curve
// ---------------------------------------------------------------------------

/**
 * d3's centripetal Catmull-Rom spline, with one safeguard: a spline swings
 * past its points, so after a sharp drop it would dip below the axis and
 * paint over the labels. Its Bezier control points are held inside the plot
 * box; a cubic Bezier never leaves the hull of its control points, so the
 * line cannot leave the box either. Curves that do not overshoot are
 * untouched.
 */
export function createSpeedCurve(plotSize: PlotSize): CurveFactory {
  const top = PLOT_MARGIN.top;
  const bottom = plotSize.height - X_AXIS_HEIGHT - PLOT_MARGIN.bottom;
  const clampY = (y: number) => clamp(y, top, Math.max(bottom, top));

  return (context) => {
    const bounded = {
      moveTo: (x: number, y: number) => context.moveTo(x, y),
      lineTo: (x: number, y: number) => context.lineTo(x, y),
      closePath: () => context.closePath(),
      bezierCurveTo: (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        x: number,
        y: number,
      ) => context.bezierCurveTo(x1, clampY(y1), x2, clampY(y2), x, y),
    };
    return curveCatmullRom.alpha(0.5)(bounded as unknown as typeof context);
  };
}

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
// Axes
// ---------------------------------------------------------------------------

export interface Axis {
  domain: [number, number];
  ticks: number[];
}

/** Equal steps from a short list of round numbers, as few as the width needs. */
export function computeTimeAxis(
  firstT: number,
  lastT: number,
  widthPx: number,
  anchor: "first" | "zero" = TIME_AXIS_ANCHOR,
): Axis {
  const start = anchor === "first" ? Math.floor(firstT) : 0;
  const end = Math.max(lastT, start + 1);
  const span = end - start;
  const maxTicks = Math.max(2, Math.floor(widthPx / MIN_X_TICK_PX));

  const step =
    TIME_STEPS.find(
      (candidate) => Math.floor(span / candidate) + 1 <= maxTicks,
    ) ?? TIME_STEPS[TIME_STEPS.length - 1];

  const ticks: number[] = [];
  for (let value = start; value <= end + 1e-9; value += step) ticks.push(value);
  return { domain: [start, end], ticks };
}

export function computeValueAxis(maxValue: number, heightPx: number): Axis {
  const maxTicks = Math.max(2, Math.floor(heightPx / MIN_Y_TICK_PX));
  const target = Math.max(maxValue, 10);

  const step =
    VALUE_STEPS.find(
      (candidate) => Math.ceil(target / candidate) + 1 <= maxTicks,
    ) ?? VALUE_STEPS[VALUE_STEPS.length - 1];

  const top = Math.ceil(target / step) * step;
  const ticks: number[] = [];
  for (let value = 0; value <= top; value += step) ticks.push(value);
  return { domain: [0, top], ticks };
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
  curve: CurveFactory;
  lines: PlannedLine[]; // rank order for color
  drawOrder: PlannedLine[]; // reverse rank, so the first line sits on top
  fillLine: PlannedLine | null;
  picker: PickerGroup[];
  pickerSummary: string;
  x: Axis;
  y: Axis;
  tooltipFor: (point: SpeedPoint) => TooltipModel;
}

const GROUPS = Object.keys(GROUP_RANK) as SpeedMetricGroup[];

function maxValue(
  series: readonly SpeedPoint[],
  ids: readonly SpeedMetricId[],
) {
  let max = 0;
  for (const point of series) {
    for (const id of ids) {
      const value = point[id];
      if (value !== undefined && value > max) max = value;
    }
  }
  return max;
}

interface ModelInput {
  series: readonly SpeedPoint[];
  selection: SpeedMetricId[];
  plotSize: PlotSize;
}

export function buildSpeedGraphModel({
  series,
  selection,
  plotSize,
}: ModelInput): SpeedGraphModel {
  const lines = planLines(selection);

  const plotWidth =
    plotSize.width - Y_AXIS_WIDTH - PLOT_MARGIN.left - PLOT_MARGIN.right;
  const plotHeight = plotSize.height - X_AXIS_HEIGHT - PLOT_MARGIN.top;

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
    curve: createSpeedCurve(plotSize),
    lines,
    drawOrder: [...lines].reverse(),
    fillLine: lines.find((line) => line.filled) ?? null,
    picker,
    pickerSummary: `metrics ${lines.length}/${MAX_LINES}`,
    x: computeTimeAxis(
      series[0]?.t ?? 0,
      series[series.length - 1]?.t ?? 0,
      plotWidth,
    ),
    y: computeValueAxis(
      maxValue(
        series,
        lines.map((line) => line.id),
      ),
      plotHeight,
    ),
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
