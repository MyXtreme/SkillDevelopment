import type { TypingSession } from "../../context/TypingContext";
import {
  PERFORMANCE_THRESHOLDS,
  RHYTHM_THRESHOLDS,
} from "../../typingDefaults";
import type { FillTexture } from "../accuracy/mistakeMeta";
import type { TimelineIndex, TimelineSlice } from "../timeline/timelineIndex";

export type RhythmType =
  | "steady"
  | "acceleration"
  | "slowdown"
  | "erratic"
  | "pause"
  | "afk";

export interface RhythmSegment {
  type: RhythmType;
  startMs: number;
  endMs: number;
  charStart: number;
  charEnd: number;
}

export interface RhythmAnalysis {
  segments: RhythmSegment[];
  /** Share of the test's duration, sums to 1 when there is any. */
  shareByType: Record<RhythmType, number>;
  totalMs: number;
}

export interface RhythmMeta {
  label: string;
  colorVar: string;
  texture: FillTexture;
  order: number;
  description: string;
}

// Ink + accent only: rhythm is the calmer counterpart of the mistake palette.
export const RHYTHM_META: Record<RhythmType, RhythmMeta> = {
  steady: {
    label: "Steady",
    colorVar: "var(--rhythm-steady)",
    texture: "solid",
    order: 0,
    description: "holding your pace",
  },
  acceleration: {
    label: "Acceleration",
    colorVar: "var(--rhythm-acceleration)",
    texture: "hatch45",
    order: 1,
    description: "speeding up",
  },
  slowdown: {
    label: "Slowdown",
    colorVar: "var(--rhythm-slowdown)",
    texture: "solid",
    order: 2,
    description: "slowing down",
  },
  erratic: {
    label: "Erratic",
    colorVar: "var(--rhythm-erratic)",
    texture: "cross",
    order: 3,
    description: "uneven key timing",
  },
  pause: {
    label: "Pause",
    colorVar: "var(--rhythm-pause)",
    texture: "solid",
    order: 4,
    description: "short hesitation",
  },
  afk: {
    label: "AFK",
    colorVar: "var(--rhythm-afk)",
    texture: "outline",
    order: 5,
    description: "away from the keyboard",
  },
};

export const RHYTHM_TYPES_IN_ORDER = (
  Object.keys(RHYTHM_META) as RhythmType[]
).sort((a, b) => RHYTHM_META[a].order - RHYTHM_META[b].order);

const CHARS_PER_WORD = PERFORMANCE_THRESHOLDS.CPM_TO_WPM_DIVISOR;

function sliceSpeed(slice: TimelineSlice): number {
  const minutes = (slice.endMs - slice.startMs) / 60000;
  if (minutes <= 0) return 0;
  return slice.insertTimes.length / CHARS_PER_WORD / minutes;
}

/** Coefficient of variation of the gaps between keys. */
function intervalVariation(times: readonly number[]): number {
  if (times.length < 4) return 0;
  let sum = 0;
  let sumSquares = 0;
  const count = times.length - 1;
  for (let i = 1; i < times.length; i++) {
    const gap = times[i] - times[i - 1];
    sum += gap;
    sumSquares += gap * gap;
  }
  const mean = sum / count;
  if (mean <= 0) return 0;
  const variance = Math.max(0, sumSquares / count - mean * mean);
  return Math.sqrt(variance) / mean;
}

function classifySlices(slices: readonly TimelineSlice[]): RhythmType[] {
  const { TREND_WINDOW, TREND_RATIO, ERRATIC_CV } = RHYTHM_THRESHOLDS;
  const speeds: number[] = [];

  return slices.map((slice) => {
    if (slice.insertTimes.length === 0) return "pause";
    const speed = sliceSpeed(slice);
    const recent = speeds.slice(-TREND_WINDOW);
    speeds.push(speed);

    if (intervalVariation(slice.insertTimes) > ERRATIC_CV) return "erratic";
    if (recent.length === 0) return "steady";

    const baseline = recent.reduce((a, b) => a + b, 0) / recent.length;
    if (baseline <= 0) return "acceleration";
    const change = (speed - baseline) / baseline;
    if (change > TREND_RATIO) return "acceleration";
    if (change < -TREND_RATIO) return "slowdown";
    return "steady";
  });
}

interface Piece {
  type: RhythmType;
  startMs: number;
  endMs: number;
}

/** Cuts [start, end) out of the pieces and inserts a piece of `type` there. */
function paint(pieces: Piece[], start: number, end: number, type: RhythmType) {
  const result: Piece[] = [];
  for (const piece of pieces) {
    if (piece.endMs <= start || piece.startMs >= end) {
      result.push(piece);
      continue;
    }
    if (piece.startMs < start) {
      result.push({ ...piece, endMs: start });
    }
    if (piece.endMs > end) {
      result.push({ ...piece, startMs: end });
    }
  }
  result.push({ type, startMs: start, endMs: end });
  result.sort((a, b) => a.startMs - b.startMs);
  return result;
}

function mergeNeighbours(pieces: Piece[]): Piece[] {
  const merged: Piece[] = [];
  for (const piece of pieces) {
    const last = merged[merged.length - 1];
    if (last && last.type === piece.type && last.endMs >= piece.startMs) {
      last.endMs = Math.max(last.endMs, piece.endMs);
    } else {
      merged.push({ ...piece });
    }
  }
  return merged;
}

const isIdle = (type: RhythmType) => type === "pause" || type === "afk";

/** Typing fragments shorter than the minimum join the typing before them. */
function foldFragments(pieces: Piece[]): Piece[] {
  const { MIN_SEGMENT_MS } = RHYTHM_THRESHOLDS;
  const result: Piece[] = [];
  for (const piece of pieces) {
    const last = result[result.length - 1];
    const short = piece.endMs - piece.startMs < MIN_SEGMENT_MS;
    if (short && !isIdle(piece.type) && last && !isIdle(last.type)) {
      last.endMs = piece.endMs;
    } else {
      result.push({ ...piece });
    }
  }
  return mergeNeighbours(result);
}

function charRangeOf(
  piece: Piece,
  slices: readonly TimelineSlice[],
): [number, number] {
  let start = Infinity;
  let end = -Infinity;
  let fallback = 0;
  for (const slice of slices) {
    if (slice.endMs <= piece.startMs) {
      fallback = slice.charEnd;
      continue;
    }
    if (slice.startMs >= piece.endMs) break;
    if (slice.charEnd > slice.charStart) {
      start = Math.min(start, slice.charStart);
      end = Math.max(end, slice.charEnd);
    }
  }
  return start === Infinity ? [fallback, fallback] : [start, end];
}

export function analyzeRhythm(
  session: TypingSession,
  timeline: TimelineIndex,
): RhythmAnalysis {
  const { slices } = timeline;
  const shareByType = Object.fromEntries(
    RHYTHM_TYPES_IN_ORDER.map((type) => [type, 0]),
  ) as Record<RhythmType, number>;

  if (slices.length === 0) return { segments: [], shareByType, totalMs: 0 };

  const types = classifySlices(slices);
  let pieces: Piece[] = slices.map((slice, i) => ({
    type: types[i],
    startMs: slice.startMs,
    endMs: slice.endMs,
  }));
  const totalMs = slices[slices.length - 1].endMs;

  // Pauses the observer measured are the truth about idleness.
  for (const pause of session.body.pauseEvent) {
    const start = Math.max(0, pause.startElapsedMs);
    const end = Math.min(totalMs, pause.endElapsedMs ?? totalMs);
    if (end > start) pieces = paint(pieces, start, end, pause.type);
  }

  pieces = foldFragments(mergeNeighbours(pieces));

  const segments: RhythmSegment[] = pieces.map((piece) => {
    const [charStart, charEnd] = charRangeOf(piece, slices);
    return { ...piece, charStart, charEnd };
  });

  if (totalMs > 0) {
    for (const segment of segments) {
      shareByType[segment.type] +=
        (segment.endMs - segment.startMs) / totalMs;
    }
  }

  return { segments, shareByType, totalMs };
}
