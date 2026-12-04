import { curveCatmullRom, type CurveFactory } from "d3-shape";
import type { SpeedPoint } from "../speedAnalyzer";
import {
  SPEED_METRICS,
  type AccuracyMode,
  type SpeedMetricGroup,
  type SpeedMetricId,
} from "../speedMetrics";

import { clamp } from "../../../../../shared/utils";
import { MISTAKE_META } from "../../accuracy/mistakeMeta";
import type { TimelineSlice } from "../../timeline/timelineIndex";
import {
  formatTime,
  formatToStringIfEmptyFill,
} from "../../../typingUtils/formatters";

export const Y_AXIS_WIDTH = 40;
/** Right axis: mistakes per slice, independent of the speed scale. */
export const ERROR_AXIS_WIDTH = 32;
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
const ACCURACY_RANK: Record<AccuracyMode, number> = {
  standard: 0,
  strict: 1,
  raw: 2,
};
/** Color follows the legend slot, so swapping a slot's metric keeps its color. */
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

export interface PlotSize {
  width: number;
  height: number;
}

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
// Lines
// ---------------------------------------------------------------------------

export interface PlannedLine<K extends SpeedMetricId = SpeedMetricId> {
  id: K;
  label: string;
  color: string;
  strokeWidth: number;
  strokeDasharray: string | undefined;
  strokeLinecap: "butt" | "round";
  filled: boolean;
}

/**
 * Orders the selection (group first, then the order it was chosen in), gives
 * each line its color by rank and its stroke by accuracy mode, and picks the
 * ONE cumulative line that gets the gradient: best group, then standard >
 * strict > raw, then whichever comes first.
 */
export function planLines<K extends SpeedMetricId>(
  visible: readonly K[],
): PlannedLine<K>[] {
  const ordered = [...new Set(visible)].slice(0, LINE_COLORS.length);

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
      strokeWidth: 2.5,
      strokeDasharray: stroke.dash,
      strokeLinecap: stroke.cap,
      filled: id === fillId,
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

/** Share of the data's range kept as air under its lowest point. */
const VALUE_FLOOR_AIR = 0.2;

/**
 * Fits the data, not zero to max: a test typed entirely above 40 wpm gets an
 * axis that starts near 40, so the plot is spent where the line is. Bounds
 * land on round steps; the floor drops to 0 when the data comes close to it.
 */
export function computeValueAxis(
  minValue: number,
  maxValue: number,
  heightPx: number,
): Axis {
  const maxTicks = Math.max(2, Math.floor(heightPx / MIN_Y_TICK_PX));
  const high = Math.max(maxValue, 10);
  const low = clamp(minValue, 0, high);
  const floor = Math.max(0, low - Math.max(high - low, 10) * VALUE_FLOOR_AIR);

  const bounds = (step: number) => ({
    bottom: Math.floor(floor / step) * step,
    top: Math.ceil(high / step) * step,
  });
  const step =
    VALUE_STEPS.find((candidate) => {
      const { bottom, top } = bounds(candidate);
      return (top - bottom) / candidate + 1 <= maxTicks;
    }) ?? VALUE_STEPS[VALUE_STEPS.length - 1];

  const { bottom, top } = bounds(step);
  const ticks: number[] = [];
  for (let value = bottom; value <= top + 1e-9; value += step)
    ticks.push(value);
  return { domain: [bottom, top], ticks };
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

export interface TooltipModel {
  time: string;
  rows: { id: SpeedMetricId; label: string; color: string; value: string }[];
}

export interface PlotArea {
  left: number;
  right: number;
  top: number;
  bottom: number; // the x-axis line
}

/**
 * A mistake mark: one per slice that had mistakes, placed on the error axis
 * by how many it had, colored by the type that occurred most.
 */
export interface ErrorTick {
  sliceIndex: number;
  x: number;
  y: number; // on the error axis, not tied to any speed line
  units: number;
  colorVar: string;
}

/**
 * 0 to the busiest slice's count plus one, so the busiest marks sit one
 * step under the top instead of on the plot's edge.
 */
export function computeErrorAxis(maxUnits: number, heightPx: number): Axis {
  const maxTicks = Math.max(2, Math.floor(heightPx / MIN_Y_TICK_PX));
  const target = Math.max(0, Math.round(maxUnits)) + 1;
  const step =
    VALUE_STEPS.find(
      (candidate) => Math.ceil(target / candidate) + 1 <= maxTicks,
    ) ?? VALUE_STEPS[VALUE_STEPS.length - 1];
  const top = Math.ceil(target / step) * step;
  const ticks: number[] = [];
  for (let value = 0; value <= top; value += step) ticks.push(value);
  return { domain: [0, top], ticks };
}

export interface SpeedGraphModel<K extends SpeedMetricId = SpeedMetricId> {
  curve: CurveFactory;
  plot: PlotArea;
  xToPx: (t: number) => number;
  yToPx: (value: number) => number;
  /** Mistakes per slice → vertical pixel, on the right-hand scale. */
  errorToPx: (units: number) => number;
  /** Nearest point to a horizontal pixel position, -1 without points. */
  indexAtPx: (px: number) => number;
  errorTicks: ErrorTick[];
  lines: PlannedLine<K>[]; // rank order for color
  drawOrder: PlannedLine<K>[]; // reverse rank, so the first line sits on top
  fillLine: PlannedLine<K> | null;
  x: Axis;
  y: Axis;
  errors: Axis;
  tooltipFor: (point: SpeedPoint<K>) => TooltipModel;
}

function valueRange<K extends SpeedMetricId>(
  series: readonly SpeedPoint<K>[],
  ids: readonly K[],
) {
  let min = Infinity;
  let max = 0;
  for (const point of series) {
    for (const id of ids) {
      const value = point[id];
      if (!Number.isFinite(value)) continue;
      if (value > max) max = value;
      if (value < min) min = value;
    }
  }
  return { min: Number.isFinite(min) ? min : 0, max };
}

interface ModelInput<K extends SpeedMetricId> {
  series: readonly SpeedPoint<K>[];
  visible: readonly K[];
  plotSize: PlotSize;
  slices?: readonly TimelineSlice[];
}

function nearestIndex(series: readonly { t: number }[], t: number): number {
  if (series.length === 0) return -1;
  let low = 0;
  let high = series.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (series[mid].t < t) low = mid + 1;
    else high = mid;
  }
  if (low > 0 && t - series[low - 1].t < series[low].t - t) return low - 1;
  return low;
}

export function buildSpeedGraphModel<K extends SpeedMetricId>({
  series,
  visible,
  plotSize,
  slices = [],
}: ModelInput<K>): SpeedGraphModel<K> {
  const lines = planLines(visible);

  const plotWidth =
    plotSize.width -
    Y_AXIS_WIDTH -
    ERROR_AXIS_WIDTH -
    PLOT_MARGIN.left -
    PLOT_MARGIN.right;
  const plotHeight = plotSize.height - X_AXIS_HEIGHT - PLOT_MARGIN.top;

  const x = computeTimeAxis(
    series[0]?.t ?? 0,
    series[series.length - 1]?.t ?? 0,
    plotWidth,
  );
  const range = valueRange(
    series,
    lines.map((line) => line.id),
  );
  const y = computeValueAxis(range.min, range.max, plotHeight);
  const errors = computeErrorAxis(
    slices.reduce((max, slice) => Math.max(max, slice.units), 0),
    plotHeight,
  );

  const plot: PlotArea = {
    left: PLOT_MARGIN.left + Y_AXIS_WIDTH,
    right: plotSize.width - PLOT_MARGIN.right - ERROR_AXIS_WIDTH,
    top: PLOT_MARGIN.top,
    bottom: plotSize.height - X_AXIS_HEIGHT - PLOT_MARGIN.bottom,
  };
  const xSpan = x.domain[1] - x.domain[0] || 1;
  const ySpan = y.domain[1] - y.domain[0] || 1;
  const xToPx = (t: number) =>
    plot.left + ((t - x.domain[0]) / xSpan) * (plot.right - plot.left);
  const yToPx = (value: number) =>
    plot.bottom - ((value - y.domain[0]) / ySpan) * (plot.bottom - plot.top);
  const errorToPx = (units: number) =>
    plot.bottom - (units / (errors.domain[1] || 1)) * (plot.bottom - plot.top);
  const pxToT = (px: number) =>
    x.domain[0] + ((px - plot.left) / (plot.right - plot.left || 1)) * xSpan;

  const errorTicks: ErrorTick[] = [];
  slices.forEach((slice, sliceIndex) => {
    const point = series[slice.pointIndex];
    if (!slice.dominant || slice.units === 0 || !point) return;
    errorTicks.push({
      sliceIndex,
      x: xToPx(point.t),
      y: errorToPx(slice.units),
      units: slice.units,
      colorVar: MISTAKE_META[slice.dominant].colorVar,
    });
  });

  return {
    curve: createSpeedCurve(plotSize),
    plot,
    xToPx,
    yToPx,
    errorToPx,
    indexAtPx: (px) => nearestIndex(series, pxToT(px)),
    errorTicks,
    lines,
    drawOrder: [...lines].reverse(),
    fillLine: lines.find((line) => line.filled) ?? null,
    x,
    y,
    errors,
    tooltipFor: (point) => ({
      time: formatTime(point.t),
      rows: lines.map((line) => ({
        id: line.id,
        label: line.label,
        color: line.color,
        value: formatToStringIfEmptyFill(point[line.id]),
      })),
    }),
  };
}
