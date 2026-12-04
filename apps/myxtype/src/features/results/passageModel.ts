import {
  buildMistakeBreakdown,
  type CharState,
  type Mistake,
  type MistakeBreakdown,
  type MistakeType,
} from "@myx/typing-core";
import { lastIndexAtOrBefore } from "@myx/utils";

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

/** A character that carries a mistake (still wrong or fixed). */
export const isMarked = (mark: CharMark) =>
  mark.kind === "uncorrected" || mark.kind === "corrected";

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

/** The row a character sits on (the first row for anything before it). */
export function rowOfChar(rows: readonly PassageRow[], charIndex: number) {
  return Math.max(0, lastIndexAtOrBefore(rows, charIndex, (row) => row.charStart));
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

/** Tests that end on the text show what was never reached; others do not. */
export const visibleCharStates = (
  states: readonly CharState[],
  showUntyped: boolean,
): readonly CharState[] =>
  showUntyped ? states : states.filter((state) => state.typed !== null);

/**
 * Replay: the passage as it stood at a frame, with only the mistakes made
 * so far, laid out on the final text so nothing reflows.
 */
export function buildReplayWords(
  states: readonly CharState[],
  mistakes: readonly Mistake[],
  frame: { elapsedMs: number; text: string } | undefined,
): PassageWord[] {
  const elapsed = frame?.elapsedMs ?? 0;
  const soFar = buildMistakeBreakdown(
    mistakes.filter((mistake) => mistake.elapsedMs <= elapsed),
  );
  return buildPassageWords(statesAtFrame(states, frame?.text ?? ""), soFar);
}

/** Every printed character by its index in the text. */
export function indexPassageChars(words: readonly PassageWord[]) {
  const map = new Map<number, PassageChar>();
  for (const word of words) {
    for (const char of word.chars) map.set(char.index, char);
  }
  return map;
}

/** The first character with a mistake, where keyboard focus starts. */
export function firstMarkedIndex(words: readonly PassageWord[]): number | null {
  for (const word of words) {
    for (const char of word.chars) if (isMarked(char.mark)) return char.index;
  }
  return null;
}
