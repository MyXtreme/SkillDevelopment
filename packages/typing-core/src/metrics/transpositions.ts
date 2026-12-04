import type { Mistake } from "../model/session";

const isWhitespace = (character: string) => /\s/.test(character);

/**
 * The recorder never emits "transposed": a swap ("teh" for "the") arrives as
 * two incorrect keys. Read back, the pair is recognisable: two consecutive
 * incorrect keys at neighbouring positions whose characters are each other's
 * expected ones.
 */
export function detectTranspositions(mistakes: readonly Mistake[]): Mistake[] {
  const result = mistakes.map((mistake) => ({ ...mistake }));

  for (let i = 0; i < result.length - 1; i++) {
    const first = result[i];
    const second = result[i + 1];
    const swapped =
      first.type === "incorrect" &&
      second.type === "incorrect" &&
      second.index === first.index + 1 &&
      first.typedCharacter === second.expectedCharacter &&
      second.typedCharacter === first.expectedCharacter &&
      first.typedCharacter !== first.expectedCharacter &&
      !isWhitespace(first.typedCharacter) &&
      !isWhitespace(second.typedCharacter);

    if (swapped) {
      first.type = "transposed";
      second.type = "transposed";
      i++;
    }
  }
  return result;
}
