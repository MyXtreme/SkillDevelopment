import { moments } from "@myx/utils";
import { CHARS_PER_WORD, RHYTHM_THRESHOLDS } from "../defaults";
import type { PauseSegment } from "../model/session";
import type { TimelineIndex, TimelineSlice } from "./timeline";

/** Domain order: shares and the stacked bar follow it. */
export const RHYTHM_TYPES = [
  "steady",
  "acceleration",
  "slowdown",
  "erratic",
  "pause",
  "afk",
] as const;
export type RhythmType = (typeof RHYTHM_TYPES)[number];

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

function sliceSpeed(slice: TimelineSlice): number {
  const minutes = (slice.endMs - slice.startMs) / 60000;
  if (minutes <= 0) return 0;
  return slice.insertTimes.length / CHARS_PER_WORD / minutes;
}

/** Coefficient of variation of the gaps between keys. */
function intervalVariation(times: readonly number[]): number {
  if (times.length < 4) return 0;
  const gaps: number[] = [];
  for (let i = 1; i < times.length; i++) gaps.push(times[i] - times[i - 1]);
  const { mean, variance } = moments(gaps);
  if (mean <= 0) return 0;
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

/** Splits the run into steady / trend / erratic / idle stretches. */
export function analyzeRhythm(
  pauses: readonly PauseSegment[],
  timeline: TimelineIndex,
): RhythmAnalysis {
  const { slices } = timeline;
  const shareByType = Object.fromEntries(
    RHYTHM_TYPES.map((type) => [type, 0]),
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
  for (const pause of pauses) {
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
