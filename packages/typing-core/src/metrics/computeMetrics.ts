import type { TypingConfiguration } from "../model/config";
import type { Mistake, TypingCounters } from "../model/session";
import { analyzeAccuracy, type AccuracyMetrics } from "./accuracy";
import { analyzeConsistency, type ConsistencyAnalysis } from "./consistency";
import { deriveCrossMetrics, type DerivedMetrics } from "./derived";
import { analyzeEngagement, type EngagementAnalysis } from "./engagement";
import { analyzeProgress, type ProgressAnalysis } from "./progress";
import { finalSample, toSamples, type SpeedSample } from "./samples";
import { analyzeSpeed, type SpeedResult } from "./speed";
import type { SpeedMetricId, SpeedWindows } from "./speedFormulas";
import { totalsOf } from "./totals";
import { detectTranspositions } from "./transpositions";
import type { FinishedSession } from "./validateSession";

/**
 * The stored record of a run: everything worth keeping, nothing for display.
 * The API recomputes exactly this from the uploaded session.
 */
export interface TypingMetrics {
  schemaVersion: 1;
  sessionId: string;
  startedAt: number;
  endedAt: number;
  mode: TypingConfiguration;
  totals: TypingCounters;
  speed: { windows: SpeedWindows; summary: Record<SpeedMetricId, number> };
  accuracy: AccuracyMetrics;
  consistency: ConsistencyAnalysis;
  engagement: EngagementAnalysis;
  progress: ProgressAnalysis;
  derived: DerivedMetrics;
}

/** The metrics plus the intermediate results the view insights reuse. */
export interface MetricsComputation {
  metrics: TypingMetrics;
  samples: SpeedSample[];
  speed: SpeedResult;
  /** Every mistake in time order, with transpositions recognised. */
  mistakes: Mistake[];
}

/**
 * Orchestrates the authoritative metrics: build the samples once, then hand
 * each analysis exactly what it needs.
 */
export function computeMetrics(
  session: FinishedSession,
  windows: SpeedWindows,
): MetricsComputation {
  const { header, body } = session;
  const samples = toSamples(session);
  const final = finalSample(samples);
  const mistakes = detectTranspositions(body.mistakeEvent);

  const totals = totalsOf(body.timeLine);
  const speed = analyzeSpeed(samples, windows);
  const accuracy = analyzeAccuracy(final, mistakes);
  const engagement = analyzeEngagement(body.pauseEvent);
  const progress = analyzeProgress(header, body.text.length, final);
  const consistency = analyzeConsistency(samples);

  return {
    metrics: {
      schemaVersion: 1,
      sessionId: header.id,
      startedAt: header.startTimestamp,
      endedAt: header.endTimestamp,
      mode: header.configuration,
      totals,
      speed: {
        windows: {
          rollingWindowSec: windows.rollingWindowSec,
          burstWindowSec: windows.burstWindowSec,
        },
        summary: speed.summary,
      },
      accuracy,
      consistency,
      engagement,
      progress,
      derived: deriveCrossMetrics(speed.summary, totals, engagement, progress),
    },
    samples,
    speed,
    mistakes,
  };
}
