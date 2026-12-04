import type { Mistake, MistakeType } from "../../context/TypingContext";
import { MISTAKE_META, MISTAKE_TYPES_IN_ORDER } from "./mistakeMeta";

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

function continuesSpamStreak(previous: Mistake | null, mistake: Mistake) {
  return (
    mistake.type === "spam" &&
    previous?.type === "spam" &&
    previous.index === mistake.index &&
    previous.typedCharacter === mistake.typedCharacter
  );
}

/**
 * Units are what the breakdown counts. A spam streak (the same blocked key
 * hammered at one position) is one unit however long it lasts, so a single
 * stuck key does not drown out genuine mistakes. Everything else: one event,
 * one unit.
 */
export function countUnits(mistakes: readonly Mistake[]): number {
  let units = 0;
  let previous: Mistake | null = null;
  for (const mistake of mistakes) {
    if (!continuesSpamStreak(previous, mistake)) units++;
    previous = mistake;
  }
  return units;
}

/** Most frequent type; ties go to the earlier type in the palette order. */
export function dominantType(mistakes: readonly Mistake[]): MistakeType | null {
  if (mistakes.length === 0) return null;
  const counts = new Map<MistakeType, number>();
  for (const mistake of mistakes) {
    counts.set(mistake.type, (counts.get(mistake.type) ?? 0) + 1);
  }
  let best: MistakeType | null = null;
  let bestCount = 0;
  for (const type of MISTAKE_TYPES_IN_ORDER) {
    const count = counts.get(type) ?? 0;
    if (count > bestCount) {
      best = type;
      bestCount = count;
    }
  }
  return best;
}

export interface MistakeTally {
  type: MistakeType;
  events: number; // every recorded key
  units: number; // spam streaks collapsed
  share: number; // 0..1 of totalUnits
}

export interface MistakeBreakdown {
  tallies: MistakeTally[]; // palette order, empty types dropped
  totalUnits: number;
  totalEvents: number;
  mistakesByIndex: Map<number, Mistake[]>; // every mistake at a character
  dominantByIndex: Map<number, MistakeType>;
}

export function buildMistakeBreakdown(
  mistakes: readonly Mistake[],
): MistakeBreakdown {
  const byType = new Map<MistakeType, Mistake[]>();
  const mistakesByIndex = new Map<number, Mistake[]>();

  for (const mistake of mistakes) {
    const ofType = byType.get(mistake.type) ?? [];
    ofType.push(mistake);
    byType.set(mistake.type, ofType);

    const atIndex = mistakesByIndex.get(mistake.index) ?? [];
    atIndex.push(mistake);
    mistakesByIndex.set(mistake.index, atIndex);
  }

  // Spam streaks are consecutive in time, so units are counted on the full
  // list and attributed to the type of the key that opened the unit.
  const unitsByType = new Map<MistakeType, number>();
  let previous: Mistake | null = null;
  for (const mistake of mistakes) {
    if (!continuesSpamStreak(previous, mistake)) {
      unitsByType.set(mistake.type, (unitsByType.get(mistake.type) ?? 0) + 1);
    }
    previous = mistake;
  }

  let totalUnits = 0;
  for (const units of unitsByType.values()) totalUnits += units;

  const tallies: MistakeTally[] = [];
  for (const type of MISTAKE_TYPES_IN_ORDER) {
    const units = unitsByType.get(type) ?? 0;
    if (units === 0) continue;
    tallies.push({
      type,
      events: byType.get(type)?.length ?? 0,
      units,
      share: totalUnits > 0 ? units / totalUnits : 0,
    });
  }

  const dominantByIndex = new Map<number, MistakeType>();
  for (const [index, atIndex] of mistakesByIndex) {
    const dominant = dominantType(atIndex);
    if (dominant) dominantByIndex.set(index, dominant);
  }

  return {
    tallies,
    totalUnits,
    totalEvents: mistakes.length,
    mistakesByIndex,
    dominantByIndex,
  };
}

export const mistakeLabel = (type: MistakeType) => MISTAKE_META[type].label;
