import type { MistakeType } from "../../../context/TypingContext";
import { MISTAKE_META } from "../../accuracy/mistakeMeta";
import type { RhythmSegment } from "../../rhythm/rhythmAnalyzer";
import {
  rowOfChar,
  wrapPassage,
  type PassageRow,
  type PassageWord,
} from "../passageModel";
import type { SegmentHighlight } from "../resultSyncStore";

/** Columns of the abstract map: narrow and tall, like an editor minimap. */
export const MINIMAP_COLUMN_PX = 5;
const MIN_COLUMNS = 12;
const MAX_COLUMNS = 48;
const MAX_PITCH = 8;
const MIN_PITCH = 2;

export interface MinimapStrip {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  colorVar: string;
  opacity: number;
  mistake: MistakeType | null;
  charStart: number;
  charEnd: number;
}

export interface MinimapModel {
  rows: PassageRow[];
  strips: MinimapStrip[];
  columns: number;
  columnWidth: number;
  pitch: number; // row height + gap
  barHeight: number;
  contentHeight: number;
  /** Rectangles (one per row) covering a character range. */
  rangeRects: (start: number, end: number) => { x: number; y: number; width: number }[];
  /** Character under a point, -1 outside. */
  charAt: (x: number, y: number) => number;
}

export function minimapColumns(width: number) {
  return Math.max(
    MIN_COLUMNS,
    Math.min(MAX_COLUMNS, Math.floor(width / MINIMAP_COLUMN_PX)),
  );
}

export function buildMinimapModel(
  words: readonly PassageWord[],
  size: { width: number; height: number },
): MinimapModel {
  const columns = minimapColumns(size.width);
  const columnWidth = size.width / columns;
  const rows = wrapPassage(words, columns);
  const pitch =
    rows.length > 0
      ? Math.max(MIN_PITCH, Math.min(MAX_PITCH, size.height / rows.length))
      : MAX_PITCH;
  const barHeight = Math.max(1, pitch * 0.7);

  const strips: MinimapStrip[] = [];
  rows.forEach((row, rowIndex) => {
    for (const { word: wordIndex, column } of row.words) {
      const word = words[wordIndex];
      const { mark } = word;
      let colorVar = "var(--color-secondary)";
      let opacity = 0.32;
      let mistake: MistakeType | null = null;
      if (mark.kind === "untyped") opacity = 0.12;
      if (mark.kind === "uncorrected" || mark.kind === "corrected") {
        colorVar = MISTAKE_META[mark.type].colorVar;
        opacity = mark.kind === "uncorrected" ? 1 : 0.5;
        mistake = mark.type;
      }
      strips.push({
        key: `${word.charStart}`,
        x: column * columnWidth,
        y: rowIndex * pitch,
        width: Math.max(1, Math.max(word.length, 1) * columnWidth - 1),
        height: barHeight,
        colorVar,
        opacity,
        mistake,
        charStart: word.charStart,
        charEnd: word.charEnd,
      });
    }
  });

  const columnOf = (row: PassageRow, charIndex: number) => {
    for (const { word: wordIndex, column } of row.words) {
      const word = words[wordIndex];
      if (charIndex < word.charEnd) {
        return column + Math.max(0, charIndex - word.charStart);
      }
    }
    return columns;
  };

  return {
    rows,
    strips,
    columns,
    columnWidth,
    pitch,
    barHeight,
    contentHeight: rows.length * pitch,
    rangeRects: (start, end) => {
      if (rows.length === 0) return [];
      const last = Math.max(start, end - 1);
      const first = rowOfChar(rows, start);
      const final = rowOfChar(rows, last);
      const rects: { x: number; y: number; width: number }[] = [];
      for (let r = first; r <= final; r++) {
        const row = rows[r];
        const from = columnOf(row, Math.max(start, row.charStart));
        const to = columnOf(row, Math.min(last, row.charEnd - 1)) + 1;
        rects.push({
          x: from * columnWidth,
          y: r * pitch,
          width: Math.max(columnWidth, (to - from) * columnWidth),
        });
      }
      return rects;
    },
    charAt: (x, y) => {
      if (rows.length === 0) return -1;
      const rowIndex = Math.max(
        0,
        Math.min(rows.length - 1, Math.floor(y / pitch)),
      );
      const column = x / columnWidth;
      const row = rows[rowIndex];
      let best = row.charStart;
      for (const { word: wordIndex, column: start } of row.words) {
        const word = words[wordIndex];
        if (column < start) break;
        best =
          word.charStart +
          Math.min(Math.max(0, Math.floor(column - start)), Math.max(0, word.length - 1));
      }
      return best;
    },
  };
}

/** Whether a strip stays lit while a stacked-bar segment is hovered. */
export function stripMatches(
  strip: MinimapStrip,
  highlight: SegmentHighlight,
  rhythmSegments: readonly RhythmSegment[],
): boolean {
  if (!highlight) return true;
  if (highlight.kind === "mistake") return strip.mistake === highlight.type;
  return rhythmSegments.some(
    (segment) =>
      segment.type === highlight.type &&
      segment.charEnd > strip.charStart &&
      segment.charStart < strip.charEnd,
  );
}
