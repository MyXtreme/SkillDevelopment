import type { TimeLineSnapshot, TypingCounters } from "../model/session";

/** The counters as of the last timeline snapshot. */
export function totalsOf(timeLine: readonly TimeLineSnapshot[]): TypingCounters {
  const final = timeLine[timeLine.length - 1];
  return {
    typedChars: final.typedChars,
    errorChars: final.errorChars,
    backspaces: final.backspaces,
    otherKeys: final.otherKeys,
    textChars: final.textChars,
    correctChars: final.correctChars,
  };
}
