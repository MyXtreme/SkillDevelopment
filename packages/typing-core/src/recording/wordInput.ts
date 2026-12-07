import { textWords, typedWords } from "../text/alignWords";

/** Letters a word takes past its end before more are blocked. */
export const MAX_EXTRAS_PER_WORD = 10;

export interface SkippedLetter {
  index: number;
  expected: string;
}

/** What one key does to the raw input, decided word by word. */
export type WordKey =
  /** Nothing happens: a space before any letter, a locked or empty undo. */
  | { kind: "ignore"; reason: "emptyWord" | "lockedWord" | "nothingToDelete" | "pastText" }
  /** A letter inside the word, compared with `expected`. */
  | { kind: "letter"; textIndex: number; expected: string }
  /** A letter past the word's end; `textIndex` is the word's last letter. */
  | { kind: "extra"; textIndex: number; blocked: boolean }
  /**
   * Ends the word. `skipped` lists the letters it leaves untyped;
   * `textIndex` is the separator after the word.
   */
  | { kind: "space"; textIndex: number; skipped: SkippedLetter[]; lastWord: boolean }
  /** Removes the last raw character (a letter, an extra or a space). */
  | { kind: "delete"; removed: "letter" | "extra" | "space"; textIndex: number };

export function resolveWordKey(
  text: string,
  typed: string,
  key: string,
): WordKey {
  const words = textWords(text);
  const inputs = typedWords(typed);
  const wordIndex = inputs.length - 1;
  const word = words[wordIndex];
  const input = inputs[wordIndex];

  if (key === "Backspace") {
    if (typed.length === 0) return { kind: "ignore", reason: "nothingToDelete" };
    if (input.length > 0) {
      const { start, end } = word ?? { start: text.length, end: text.length };
      const position = input.length - 1;
      return position < end - start
        ? { kind: "delete", removed: "letter", textIndex: start + position }
        : { kind: "delete", removed: "extra", textIndex: end - 1 };
    }
    // At a word's start: only a word with a mistake can be reopened.
    const previous = words[wordIndex - 1];
    const previousInput = inputs[wordIndex - 1];
    if (previous && previousInput === text.slice(previous.start, previous.end)) {
      return { kind: "ignore", reason: "lockedWord" };
    }
    return { kind: "delete", removed: "space", textIndex: previous?.end ?? 0 };
  }

  if (!word) return { kind: "ignore", reason: "pastText" };
  const length = word.end - word.start;

  if (key === " ") {
    if (input.length === 0) return { kind: "ignore", reason: "emptyWord" };
    const skipped: SkippedLetter[] = [];
    for (let i = input.length; i < length; i++) {
      skipped.push({ index: word.start + i, expected: text[word.start + i] });
    }
    return {
      kind: "space",
      textIndex: word.end,
      skipped,
      lastWord: wordIndex === words.length - 1,
    };
  }

  if (input.length < length) {
    const textIndex = word.start + input.length;
    return { kind: "letter", textIndex, expected: text[textIndex] };
  }
  return {
    kind: "extra",
    textIndex: word.end - 1,
    blocked: input.length - length >= MAX_EXTRAS_PER_WORD,
  };
}

/** A words test is over once its last word is typed to full length. */
export function completesText(text: string, typed: string): boolean {
  const words = textWords(text);
  const inputs = typedWords(typed);
  if (words.length === 0) return typed.length > 0;
  if (inputs.length > words.length) return true;
  if (inputs.length < words.length) return false;
  const last = words[words.length - 1];
  return inputs[inputs.length - 1].length >= last.end - last.start;
}
