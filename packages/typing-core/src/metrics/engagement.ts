import type { PauseSegment } from "../model/session";

export interface EngagementAnalysis {
  pauseMs: number; // time in short pauses
  afkMs: number; // time away from the keyboard
  pauseCount: number;
  averagePauseMs: number;
}

/** Time spent hesitating or away, from the observed pause segments. */
export function analyzeEngagement(
  pauses: readonly PauseSegment[],
): EngagementAnalysis {
  let pauseMs = 0;
  let afkMs = 0;
  for (const segment of pauses) {
    const duration = segment.durationMs ?? 0;
    if (segment.type === "afk") afkMs += duration;
    else pauseMs += duration;
  }

  const pauseCount = pauses.length;
  return {
    pauseMs,
    afkMs,
    pauseCount,
    averagePauseMs: pauseCount > 0 ? (pauseMs + afkMs) / pauseCount : 0,
  };
}
