import { PERFORMANCE_THRESHOLDS } from "../defaults";
import type { MistakeType } from "../model/session";

/** What the classifier remembers between keys. */
export interface MistakeStreakState {
  lastTypedChar: string | null;
  lastStrokeCorrect: boolean;
  lastIncorrectChar: string | null;
  consecutiveErrorCount: number;
}

export const initialStreakState = (): MistakeStreakState => ({
  lastTypedChar: null,
  lastStrokeCorrect: true,
  lastIncorrectChar: null,
  consecutiveErrorCount: 0,
});

export interface ClassifyResult {
  /** null when the key was correct. */
  type: MistakeType | null;
  /** Spam policy: past the threshold the key is recorded but not typed. */
  shouldBlock: boolean;
  nextState: MistakeStreakState;
}

const isWhitespace = (character: string) => /\s/.test(character);

/**
 * Labels one inserted key against the expected character. "transposed" is
 * never produced here: a swap shows only once the next key arrives, so it is
 * recognised afterwards (see metrics/transpositions).
 */
export function classifyKeystroke(
  key: string,
  expectedChar: string | null,
  state: MistakeStreakState,
): ClassifyResult {
  if (key === expectedChar) {
    return {
      type: null,
      shouldBlock: false,
      nextState: {
        lastTypedChar: key,
        lastStrokeCorrect: true,
        lastIncorrectChar: null,
        consecutiveErrorCount: 0,
      },
    };
  }

  if (isWhitespace(key) && expectedChar && !isWhitespace(expectedChar)) {
    return {
      type: "miss",
      shouldBlock: false,
      nextState: {
        ...state,
        lastIncorrectChar: null,
        consecutiveErrorCount: 0,
      },
    };
  }

  if (key === state.lastIncorrectChar) {
    const count = state.consecutiveErrorCount + 1;
    const isSpam = count > PERFORMANCE_THRESHOLDS.SPAM_THRESHOLD;
    return {
      type: isSpam ? "spam" : "repeated",
      shouldBlock: isSpam,
      nextState: { ...state, consecutiveErrorCount: count },
    };
  }

  if (key === state.lastTypedChar && state.lastStrokeCorrect) {
    return {
      type: "doubleTap",
      shouldBlock: false,
      nextState: { ...state, lastIncorrectChar: key, consecutiveErrorCount: 1 },
    };
  }

  return {
    type: "incorrect",
    shouldBlock: false,
    nextState: { ...state, lastIncorrectChar: key, consecutiveErrorCount: 1 },
  };
}
