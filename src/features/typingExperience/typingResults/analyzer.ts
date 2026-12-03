import type {
  TypingConfiguration,
  TypingCounters,
} from "../context/TypingContext";
import type { ResultsConfiguration } from "../context/TypingContext";
import type { FinishedSession } from "./validateTypingSession";

import { analyzeSpeed, type SpeedAnalysis } from "./speed/speedAnalyzer";
import {
  analyzeAccuracy,
  type AccuracyAnalysis,
} from "./accuracy/accuracyAnalyzer";
import { analyzeReplay, type ReplayAnalysis } from "./replay/replayAnalyzer";
import {
  analyzeConsistency,
  analyzeEngagement,
  analyzeProgress,
  type ConsistencyAnalysis,
  type EngagementAnalysis,
  type ProgressAnalysis,
} from "./smallAnalyzers";
import type { SpeedMetricId, SpeedWindows } from "./speed/speedMetrics";

import {
  buildTimelineIndex,
  type TimelineIndex,
} from "./timeline/timelineIndex";
import { analyzeRhythm, type RhythmAnalysis } from "./rhythm/rhythmAnalyzer";

import { clamp } from "../../../shared/utils";

export type { CharState, CharStatus } from "./accuracy/accuracyAnalyzer";
export type { ReplayAnalysis, ReplayFrame } from "./replay/replayAnalyzer";
export type { SpeedAnalysis, SpeedPoint } from "./speed/speedAnalyzer";

export interface DerivedMetrics {
  uncorrectedCostWpm: number; // raw - net: speed lost to mistakes left in the text
  correctedCostWpm: number; // net - strict: speed hidden by mistakes fixed on the way
  correctionRate: number; // backspaces per typed character
  keystrokeEfficiency: number; // 0..1, typed characters among all key presses
  activeShare: number; // 0..1, share of the test not spent paused or away
}

export interface TypingAnalysis {
  sessionId: string;
  startedAt: number;
  endedAt: number;
  mode: TypingConfiguration;
  totals: TypingCounters;

  speed: SpeedAnalysis;
  accuracy: AccuracyAnalysis;
  replay: ReplayAnalysis;
  consistency: ConsistencyAnalysis;
  engagement: EngagementAnalysis;
  progress: ProgressAnalysis;

  derived: DerivedMetrics;

  // View data for the result card, never persisted.
  timeline: TimelineIndex;
  rhythm: RhythmAnalysis;
}

function deriveCrossMetrics(
  speed: SpeedAnalysis["summary"],
  totals: TypingCounters,
  engagement: EngagementAnalysis,
  progress: ProgressAnalysis,
): DerivedMetrics {
  const keystrokes = totals.typedChars + totals.backspaces + totals.otherKeys;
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

export function analyzeSession(
  session: FinishedSession,
  config: ResultsConfiguration,
): TypingAnalysis {
  const { header, body } = session;
  const final = body.timeLine[body.timeLine.length - 1];
  const totals: TypingCounters = {
    typedChars: final.typedChars,
    errorChars: final.errorChars,
    backspaces: final.backspaces,
    otherKeys: final.otherKeys,
    textChars: final.textChars,
    correctChars: final.correctChars,
  };

  const speed = analyzeSpeed(session, config.speed);
  const accuracy = analyzeAccuracy(session);
  const replay = analyzeReplay(session);
  const engagement = analyzeEngagement(session);
  const progress = analyzeProgress(session);
  const consistency = analyzeConsistency(session);
  const timeline = buildTimelineIndex(
    speed.series.map((point) => point.t),
    body.keyEvent,
    accuracy.mistakes,
    Math.max(body.text.length, body.typed.length),
  );
  const rhythm = analyzeRhythm(session, timeline);

  return {
    sessionId: header.id,
    startedAt: header.startTimestamp,
    endedAt: header.endTimestamp,
    mode: header.configuration,
    totals,
    speed,
    accuracy,
    replay,

    consistency,
    engagement,
    progress,
    derived: deriveCrossMetrics(speed.summary, totals, engagement, progress),
    timeline,
    rhythm,
  };
}

// The metrics: the part worth to persistence
export interface TypingMetrics {
  schemaVersion: 1;
  sessionId: string;
  startedAt: number;
  endedAt: number;
  mode: TypingConfiguration;
  totals: TypingCounters;
  speed: { windows: SpeedWindows; summary: Record<SpeedMetricId, number> };
  accuracy: Pick<AccuracyAnalysis, "standard" | "strict" | "errors">;
  consistency: ConsistencyAnalysis;
  engagement: EngagementAnalysis;
  progress: ProgressAnalysis;
  derived: DerivedMetrics;
}

export function analyzeMetrics(analysis: TypingAnalysis): TypingMetrics {
  return {
    schemaVersion: 1,
    sessionId: analysis.sessionId,
    startedAt: analysis.startedAt,
    endedAt: analysis.endedAt,
    mode: analysis.mode,
    totals: analysis.totals,
    speed: { windows: analysis.speed.windows, summary: analysis.speed.summary },
    accuracy: {
      standard: analysis.accuracy.standard,
      strict: analysis.accuracy.strict,
      errors: analysis.accuracy.errors,
    },
    consistency: analysis.consistency,
    engagement: analysis.engagement,
    progress: analysis.progress,
    derived: analysis.derived,
  };
}
