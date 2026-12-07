import type { Mistake, MistakeType } from "../model/session";
import { alignWords } from "../text/alignWords";

/** "missed": skipped by a space before it was reached. */
export type CharStatus = "correct" | "incorrect" | "missed" | "idleChar";

export interface CharState {
  /** Text index. */
  index: number;
  expected: string;
  typed: string | null;
  status: CharStatus;
  mistakeType: MistakeType | null;
  /** Letters typed past the word's end; only on a word's last letter. */
  extras: string;
}

/** Each character of the passage: what was expected, typed, and why wrong. */
export function describeCharacters(
  text: string,
  typed: string | null,
  mistakes: readonly Mistake[],
): CharState[] {
  const mistakeByIndex = new Map<number, Mistake>();
  for (const mistake of mistakes) mistakeByIndex.set(mistake.index, mistake);

  return alignWords(text, typed ?? "").chars.map((char, index) => {
    const status: CharStatus = char.missed
      ? "missed"
      : char.typed === null
        ? "idleChar"
        : char.typed === char.expected
          ? "correct"
          : "incorrect";
    return {
      index,
      expected: char.expected,
      typed: char.typed,
      status,
      mistakeType: mistakeByIndex.get(index)?.type ?? null,
      extras: char.extras,
    };
  });
}
