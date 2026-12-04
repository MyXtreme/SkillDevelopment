import type { Mistake } from "@myx/typing-core";

export interface MistakeRow {
  key: string;
  mistake: Mistake;
  count: number; // > 1 for a collapsed spam streak
}

/** Spam streaks (same key, same place, back to back) collapse into one row. */
export function collapseMistakes(mistakes: readonly Mistake[]): MistakeRow[] {
  const rows: MistakeRow[] = [];
  for (const mistake of mistakes) {
    const last = rows[rows.length - 1];
    if (
      last &&
      mistake.type === "spam" &&
      last.mistake.type === "spam" &&
      last.mistake.index === mistake.index &&
      last.mistake.typedCharacter === mistake.typedCharacter
    ) {
      last.count++;
    } else {
      rows.push({
        key: `${mistake.elapsedMs}-${mistake.index}-${rows.length}`,
        mistake,
        count: 1,
      });
    }
  }
  return rows;
}

/** The rows a tooltip lists, and how many more there are. */
export function mistakeRows(mistakes: readonly Mistake[], max: number) {
  const rows = collapseMistakes(mistakes);
  const shown = rows.slice(0, max);
  return { rows: shown, hidden: rows.length - shown.length };
}

export const mistakeCountLabel = (count: number) =>
  count === 1 ? "1 mistake" : `${count} mistakes`;
