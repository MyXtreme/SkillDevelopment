import type { Mistake, MistakeType } from "../model/session";

export type CharStatus = "correct" | "incorrect" | "idleChar";

export interface CharState {
  index: number;
  expected: string;
  typed: string | null;
  status: CharStatus;
  mistakeType: MistakeType | null;
}

/** Each character of the passage: what was expected, typed, and why wrong. */
export function describeCharacters(
  text: string,
  typed: string | null,
  mistakes: readonly Mistake[],
): CharState[] {
  const mistakeByIndex = new Map<number, Mistake>();
  for (const mistake of mistakes) mistakeByIndex.set(mistake.index, mistake);

  const characterCount = Math.max(text.length, typed?.length ?? 0);
  const states: CharState[] = new Array(characterCount);

  for (let index = 0; index < characterCount; index++) {
    const expected = text[index] ?? "";
    const typedCharacter = typed?.[index] ?? null;
    const status: CharStatus =
      typedCharacter === null
        ? "idleChar"
        : typedCharacter === expected
          ? "correct"
          : "incorrect";

    states[index] = {
      index,
      expected,
      typed: typedCharacter,
      status,
      mistakeType: mistakeByIndex.get(index)?.type ?? null,
    };
  }
  return states;
}
