import { clamp } from "@myx/utils";
import { keystrokesOf } from "../model/counters";
import type { TypingCounters } from "../model/session";
import type { EngagementAnalysis } from "./engagement";
import type { ProgressAnalysis } from "./progress";
import type { SpeedValues } from "./speed";

export interface DerivedMetrics {
  uncorrectedCostWpm: number; // raw - net: typing that did not end as correct text (mistakes left, characters deleted)
  correctedCostWpm: number; // net - strict: speed hidden by mistakes fixed on the way
  correctionRate: number; // backspaces per typed character
  keystrokeEfficiency: number; // 0..1, typed characters among all key presses
  activeShare: number; // 0..1, share of the test not spent paused or away
}

/** Figures that combine speed, counters, engagement and progress. */
export function deriveCrossMetrics(
  speed: SpeedValues,
  totals: TypingCounters,
  engagement: EngagementAnalysis,
  progress: ProgressAnalysis,
): DerivedMetrics {
  const keystrokes = keystrokesOf(totals);
  return {
    uncorrectedCostWpm: speed.rawWpm - speed.wpm,
    correctedCostWpm: speed.wpm - speed.strictWpm,
    correctionRate:
      totals.typedChars > 0 ? totals.backspaces / totals.typedChars : 0,
    keystrokeEfficiency: keystrokes > 0 ? totals.typedChars / keystrokes : 1,
    activeShare:
      progress.durationMs > 0
        ? clamp(
            1 - (engagement.pauseMs + engagement.afkMs) / progress.durationMs,
            0,
            1,
          )
        : 1,
  };
}
