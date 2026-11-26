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
import { analyzeReplay, type ReplayAnalysis } from "./analyzers/replayAnalyzer";

import type { SpeedMetricId, SpeedWindows } from "./speed/speedMetrics";

export type CharStatus = "correct" | "incorrect" | "idleChar";

export interface TypingAnalysis {
  sessionId: string;
  startedAt: number;
  endedAt: number;
  mode: TypingConfiguration;
  totals: TypingCounters;

  speed: SpeedAnalysis;
  accuracy: AccuracyAnalysis;
  replay: ReplayAnalysis;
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

  return {
    sessionId: header.id,
    startedAt: header.startTimestamp,
    endedAt: header.endTimestamp,
    mode: header.configuration,
    totals,

    speed,
    accuracy,
    replay,
  };
}

// The metrics: the part worth to persistence
export interface TypingMetrics {
  sessionId: string;
  startedAt: number;
  endedAt: number;
  mode: TypingConfiguration;
  totals: TypingCounters;
  speed: {
    windows: SpeedWindows;
    summary: Partial<Record<SpeedMetricId, number>>;
  };
  accuracy: AccuracyAnalysis;
}

export function analyzeMetrics(analysis: TypingAnalysis): TypingMetrics {
  return {
    sessionId: analysis.sessionId,
    startedAt: analysis.startedAt,
    endedAt: analysis.endedAt,
    mode: analysis.mode,
    totals: analysis.totals,
    speed: { windows: analysis.speed.windows, summary: analysis.speed.summary },
    accuracy: analysis.accuracy,
  };
}
