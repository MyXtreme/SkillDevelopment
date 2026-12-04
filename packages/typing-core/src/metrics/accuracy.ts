import { uncorrectedChars } from "../model/counters";
import type { Mistake, MistakeType } from "../model/session";
import { accuracyBetween } from "./speedFormulas";
import { ORIGIN_SAMPLE, type SpeedSample } from "./samples";

export interface AccuracyErrors {
  total: number; // every wrong key press, corrected or not
  corrected: number; // errors that are no longer in the text
  uncorrected: number; // errors still in the text
  byType: Partial<Record<MistakeType, number>>;
}

export interface AccuracyMetrics {
  standard: number;
  // % of typed characters that were never wrong
  strict: number;
  errors: AccuracyErrors;
}

/** Accuracy at the end of the run, from the final sample and the mistakes. */
export function analyzeAccuracy(
  final: SpeedSample,
  mistakes: readonly Mistake[],
): AccuracyMetrics {
  const uncorrected = uncorrectedChars(final);
  const byType: Partial<Record<MistakeType, number>> = {};
  for (const mistake of mistakes) {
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
  };
}
