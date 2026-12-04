import type {
  KeyStroke,
  Mistake,
  MistakeType,
} from "../../context/TypingContext";
import { countUnits, dominantType } from "../accuracy/mistakeBreakdown";

/**
 * One stretch of time between two graph points, with what was typed in it.
 * This is the bridge between the time axis (graph) and the text (minimap,
 * passage).
 */
export interface TimelineSlice {
  pointIndex: number; // index into speed.series
  startMs: number; // exclusive, except for the first slice
  endMs: number; // inclusive
  charStart: number; // [charStart, charEnd) inserted in the slice
  charEnd: number; // equal to charStart when nothing was inserted
  insertTimes: number[]; // elapsedMs of every insert, for rhythm
  mistakes: Mistake[];
  units: number; // spam streaks collapsed
  dominant: MistakeType | null;
}

export interface TimelineIndex {
  slices: TimelineSlice[];
  /** Character index → slice of its last insert, -1 if never typed. */
  sliceOfChar: Int32Array;
}

export function buildTimelineIndex(
  pointTimesSec: readonly number[],
  keyEvents: readonly KeyStroke[],
  mistakes: readonly Mistake[],
  textLength: number,
): TimelineIndex {
  const sliceOfChar = new Int32Array(Math.max(textLength, 0)).fill(-1);
  const slices: TimelineSlice[] = [];
  let keyCursor = 0;
  let mistakeCursor = 0;
  let lastCharEnd = 0;

  for (let i = 0; i < pointTimesSec.length; i++) {
    const startMs = i === 0 ? 0 : pointTimesSec[i - 1] * 1000;
    const isLast = i === pointTimesSec.length - 1;
    // The last point may be clamped to the test duration; whatever happened
    // after it still belongs to the final slice.
    const endMs = isLast ? Infinity : pointTimesSec[i] * 1000;

    let charStart = Infinity;
    let charEnd = -Infinity;
    const insertTimes: number[] = [];

    while (
      keyCursor < keyEvents.length &&
      keyEvents[keyCursor].elapsedMs <= endMs
    ) {
      const event = keyEvents[keyCursor++];
      if (event.action !== "insert") continue;
      insertTimes.push(event.elapsedMs);
      charStart = Math.min(charStart, event.cursorIndex);
      charEnd = Math.max(charEnd, event.cursorIndex + 1);
      if (event.cursorIndex >= 0 && event.cursorIndex < sliceOfChar.length) {
        sliceOfChar[event.cursorIndex] = i;
      }
    }

    const sliceMistakes: Mistake[] = [];
    while (
      mistakeCursor < mistakes.length &&
      mistakes[mistakeCursor].elapsedMs <= endMs
    ) {
      sliceMistakes.push(mistakes[mistakeCursor++]);
    }

    if (charStart === Infinity) {
      charStart = lastCharEnd;
      charEnd = lastCharEnd;
    } else {
      lastCharEnd = charEnd;
    }

    slices.push({
      pointIndex: i,
      startMs,
      endMs: isLast ? pointTimesSec[i] * 1000 : endMs,
      charStart,
      charEnd,
      insertTimes,
      mistakes: sliceMistakes,
      units: countUnits(sliceMistakes),
      dominant: dominantType(sliceMistakes),
    });
  }

  return { slices, sliceOfChar };
}

/**
 * Slice for a character, falling back to the nearest typed character before
 * it (spaces skipped by a miss, for example, were never inserted).
 */
export function sliceForChar(index: TimelineIndex, charIndex: number): number {
  for (let i = Math.min(charIndex, index.sliceOfChar.length - 1); i >= 0; i--) {
    if (index.sliceOfChar[i] >= 0) return index.sliceOfChar[i];
  }
  return index.slices.length > 0 ? 0 : -1;
}
