import type {
  Mistake,
  MistakeType,
  TypingSession,
} from "../../context/TypingContext";
import {
  ORIGIN_SAMPLE,
  accuracyBetween,
  toSamples,
} from "../speed/speedAnalyzer";
import {
  buildMistakeBreakdown,
  detectTranspositions,
  type MistakeBreakdown,
} from "./mistakeBreakdown";

export type CharStatus = "correct" | "incorrect" | "idleChar";

export interface CharState {
  index: number;
  expected: string;
  typed: string | null;
  status: CharStatus;
  mistakeType: MistakeType | null;
}

export interface AccuracyAnalysis {
  standard: number;
  // % of typed characters that were never wrong
  strict: number;
  errors: {
    total: number; // every wrong key press, corrected or not
    corrected: number; // errors that are no longer in the text
    uncorrected: number; // errors still in the text
    byType: Partial<Record<MistakeType, number>>;
  };

  /** Every mistake in time order, with transpositions recognised. */
  mistakes: Mistake[];
  breakdown: MistakeBreakdown;

  characterStates: CharState[];
  /** Tests that end on the text show what was never reached. */
  showUntypedCharacters: boolean;
}

export function analyzeAccuracy(session: TypingSession): AccuracyAnalysis {
  const { text, typed } = session.body;
  const mistakeEvent = detectTranspositions(session.body.mistakeEvent);
  const samples = toSamples(session);
  const final = samples[samples.length - 1];

  const uncorrected = final.textChars - final.correctChars;
  const byType: Partial<Record<MistakeType, number>> = {};
  for (const mistake of mistakeEvent) {
    byType[mistake.type] = (byType[mistake.type] ?? 0) + 1;
  }

  return {
    standard: accuracyBetween("standard", ORIGIN_SAMPLE, final) * 100,
    strict: accuracyBetween("strict", ORIGIN_SAMPLE, final) * 100,
    errors: {
      total: final.errorChars,
      corrected: Math.max(final.errorChars - uncorrected, 0),
      uncorrected,
      byType,
    },
    mistakes: mistakeEvent,
    breakdown: buildMistakeBreakdown(mistakeEvent),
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
