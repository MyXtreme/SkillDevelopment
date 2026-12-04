import type {
  Mistake,
  MistakeType,
  TypingSession,
} from "../../context/TypingContext";

export type CharStatus = "idleChar" | "correctChar" | "incorrectChar";

export interface CharState {
  index: number;
  expected: string;
  typed: string | null;
  status: CharStatus;
  mistakeType: MistakeType | null;
}

export interface AccuracyMapAnalysis {
  characterStates: CharState[];
  showUntypedCharacters: boolean;
}

export function analyzeAccuracyMap(
  session: TypingSession,
): AccuracyMapAnalysis {
  const { text, typed, mistakeEvent } = session.body;

  return {
    characterStates: text ? describeCharacters(text, typed, mistakeEvent) : [],
    showUntypedCharacters:
      session.header.configuration.completeOn === "textEnd",
  };
}

function describeCharacters(
  text: string,
  typed: string | null,
  mistakeEvent: Mistake[],
): CharState[] {
  const mistakeByIndex = new Map<number, Mistake>();
  for (const mistake of mistakeEvent)
    mistakeByIndex.set(mistake.index, mistake);

  const characterCount = Math.max(text.length, typed?.length ?? 0);
  const states: CharState[] = new Array(characterCount);

  for (let index = 0; index < characterCount; index++) {
    const expected = text[index] ?? "";
    const typedCharacter = typed?.[index] ?? null;
    const status: CharStatus =
      typedCharacter === null
        ? "idleChar"
        : typedCharacter === expected
          ? "correctChar"
          : "incorrectChar";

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
