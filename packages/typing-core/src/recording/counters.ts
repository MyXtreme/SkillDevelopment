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

/**
 * A backspace. `removedWasCorrect` is the deleted character's correctness,
 * undefined when there was nothing to delete.
 */
export function countDelete(
  counters: TypingCounters,
  removedWasCorrect: boolean | undefined,
): TypingCounters {
  const next = { ...counters, backspaces: counters.backspaces + 1 };
  if (removedWasCorrect === undefined) return next;
  // A deletion takes a character out of the text (net); the key that typed
  // it was still pressed (gross typedChars stays).
  return {
    ...next,
    textChars: next.textChars - 1,
    correctChars: next.correctChars - (removedWasCorrect ? 1 : 0),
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
