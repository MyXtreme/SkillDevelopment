import { bisectRight, identity } from "@myx/utils";

/** Index just past each word and its trailing whitespace. */
export function findWordEnds(text: string): number[] {
  const pattern = /\S+\s*/g;
  const ends: number[] = [];
  while (pattern.exec(text) !== null) ends.push(pattern.lastIndex);
  return ends;
}

/** Words fully passed once the cursor is at `cursor`. */
export function countWordsCompleted(
  wordEnds: readonly number[],
  cursor: number,
): number {
  return bisectRight(wordEnds, cursor, identity);
}
