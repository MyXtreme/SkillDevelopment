import type { TypingCounters } from "./session";

type TextCounts = Pick<TypingCounters, "textChars" | "correctChars">;

/** Wrong characters still in the text (the one definition everywhere). */
export const uncorrectedChars = (counts: TextCounts) =>
  counts.textChars - counts.correctChars;

/** Every physical key: typed characters, backspaces and other keys. */
export const keystrokesOf = (
  counts: Pick<TypingCounters, "typedChars" | "backspaces" | "otherKeys">,
) => counts.typedChars + counts.backspaces + counts.otherKeys;
