import { uncorrectedChars } from "../model/counters";
import type { TypingCounters, TypingSessionSummary } from "../model/session";

/** Pure counter transitions; the recorder only decides which one applies. */

export const createCounters = (): TypingCounters => ({
  typedChars: 0,
  errorChars: 0,
  backspaces: 0,
  otherKeys: 0,
  textChars: 0,
  correctChars: 0,
});

export const countOtherKey = (counters: TypingCounters): TypingCounters => ({
  ...counters,
  otherKeys: counters.otherKeys + 1,
});

/** An inserted key. A blocked key counts as pressed but never enters the text. */
export function countInsert(
  counters: TypingCounters,
  isCorrect: boolean,
  blocked: boolean,
): TypingCounters {
  const next = {
    ...counters,
    typedChars: counters.typedChars + 1,
    errorChars: counters.errorChars + (isCorrect ? 0 : 1),
  };
  if (blocked) return next;
  return {
    ...next,
    textChars: next.textChars + 1,
    correctChars: next.correctChars + (isCorrect ? 1 : 0),
  };
}

/** What one raw character added to the net text, so a backspace can undo it. */
export interface TextDelta {
  textChars: number;
  correctChars: number;
}

/**
 * A space that ends a word. Every letter it skips enters the text as a wrong
 * character (net) and counts as an error (gross). The space itself is
 * always correct: it is the key the word expected next.
 */
export function countSpace(
  counters: TypingCounters,
  skipped: number,
): { counters: TypingCounters; delta: TextDelta } {
  const delta: TextDelta = {
    textChars: 1 + skipped,
    correctChars: 1,
  };
  return {
    counters: {
      ...counters,
      typedChars: counters.typedChars + 1,
      errorChars: counters.errorChars + skipped,
      textChars: counters.textChars + delta.textChars,
      correctChars: counters.correctChars + delta.correctChars,
    },
    delta,
  };
}

/**
 * A backspace. `removed` is what the deleted character had added to the
 * text, undefined when nothing was deleted.
 */
export function countDelete(
  counters: TypingCounters,
  removed: TextDelta | undefined,
): TypingCounters {
  const next = { ...counters, backspaces: counters.backspaces + 1 };
  if (removed === undefined) return next;
  // A deletion takes characters out of the text (net); the key that typed
  // them was still pressed (gross typedChars stays).
  return {
    ...next,
    textChars: next.textChars - removed.textChars,
    correctChars: next.correctChars - removed.correctChars,
  };
}

export function summarize(counters: TypingCounters): TypingSessionSummary {
  return {
    net: {
      totalChars: counters.textChars,
      correctChars: counters.correctChars,
      incorrectChars: uncorrectedChars(counters),
    },
    gross: {
      totalKeyPresses: counters.typedChars,
      totalBackspaces: counters.backspaces,
    },
  };
}
