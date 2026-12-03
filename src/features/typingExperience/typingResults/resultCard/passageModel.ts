import type { MistakeType } from "../../context/TypingContext";
import type { CharState } from "../accuracy/accuracyAnalyzer";
import type { MistakeBreakdown } from "../accuracy/mistakeBreakdown";

export const PASSAGE_ID = "rc-passage";

/** What a character shows in the passage and in the minimap. */
export type CharMark =
  | { kind: "correct" }
  | { kind: "untyped" }
  | { kind: "uncorrected"; type: MistakeType } // still wrong in the text
  | { kind: "corrected"; type: MistakeType }; // was wrong, fixed

export interface PassageChar {
  index: number;
  shown: string; // what the passage prints: typed, else expected
  expected: string;
  typed: string | null;
  mark: CharMark;
}

export interface PassageWord {
  charStart: number; // [charStart, charEnd), trailing space included
  charEnd: number;
  length: number; // printed width in columns, trailing space excluded
  chars: PassageChar[];
  /** The strongest mark in the word, for the minimap. */
  mark: CharMark;
}

export interface PassageRow {
  charStart: number;
  charEnd: number;
  words: { word: number; column: number }[];
}

const MARK_RANK: Record<CharMark["kind"], number> = {
  untyped: 0,
  correct: 1,
  corrected: 2,
  uncorrected: 3,
};

function markOf(
  state: CharState,
  breakdown: MistakeBreakdown,
): CharMark {
  if (state.typed === null) return { kind: "untyped" };
  const recorded = breakdown.dominantByIndex.get(state.index);
  if (state.status === "incorrect") {
    return {
      kind: "uncorrected",
      type: state.mistakeType ?? recorded ?? "incorrect",
    };
  }
  if (recorded) return { kind: "corrected", type: recorded };
  return { kind: "correct" };
}

/**
 * Splits the passage into words on the expected text's spaces, so the layout
 * is the text's own and does not jump around a typed space.
 */
export function buildPassageWords(
  states: readonly CharState[],
  breakdown: MistakeBreakdown,
): PassageWord[] {
  const words: PassageWord[] = [];
  let current: PassageChar[] = [];

  const flush = () => {
    if (current.length === 0) return;
    const last = current[current.length - 1];
    const trailing = last.expected === " " ? 1 : 0;
    let mark: CharMark = current[0].mark;
    for (const char of current) {
      if (MARK_RANK[char.mark.kind] > MARK_RANK[mark.kind]) mark = char.mark;
    }
    words.push({
      charStart: current[0].index,
      charEnd: last.index + 1,
      length: current.length - trailing,
      chars: current,
      mark,
    });
    current = [];
  };

  for (const state of states) {
    current.push({
      index: state.index,
      shown: state.typed ?? state.expected,
      expected: state.expected,
      typed: state.typed,
      mark: markOf(state, breakdown),
    });
    if (state.expected === " " || state.expected === "\n") flush();
  }
  flush();
  return words;
}

/**
 * Greedy wrap, as the browser wraps the passage: every word is an inline
 * block holding its trailing space, and one that does not fit in what is
 * left of the row starts the next one.
 */
export function wrapPassage(
  words: readonly PassageWord[],
  charsPerLine: number,
): PassageRow[] {
  const rows: PassageRow[] = [];
  let row: PassageRow | null = null;
  let column = 0;

  words.forEach((word, index) => {
    const width = Math.max(word.charEnd - word.charStart, 1);
    if (!row || (column > 0 && column + width > charsPerLine)) {
      row = { charStart: word.charStart, charEnd: word.charEnd, words: [] };
      rows.push(row);
      column = 0;
    }
    row.words.push({ word: index, column });
    row.charEnd = word.charEnd;
    column += word.charEnd - word.charStart;
    const endsLine = word.chars[word.chars.length - 1]?.expected === "\n";
    if (endsLine) row = null;
  });
  return rows;
}

export function rowOfChar(rows: readonly PassageRow[], charIndex: number) {
  let low = 0;
  let high = rows.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >>> 1;
    if (rows[mid].charStart <= charIndex) low = mid;
    else high = mid - 1;
  }
  return Math.max(0, low);
}

/** Replay: the passage as it stood after a frame, against the final layout. */
export function statesAtFrame(
  finalStates: readonly CharState[],
  frameText: string,
): CharState[] {
  return finalStates.map((state) => {
    const typed = frameText[state.index] ?? null;
    return {
      ...state,
      typed,
      status:
        typed === null
          ? "idleChar"
          : typed === state.expected
            ? "correct"
            : "incorrect",
      mistakeType: typed !== null && typed !== state.expected
        ? state.mistakeType
        : null,
    };
  });
}
