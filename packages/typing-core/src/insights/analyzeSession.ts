import type { TypingConfiguration } from "../model/config";
import type { Mistake, TypingCounters } from "../model/session";
import type { AccuracyMetrics } from "../metrics/accuracy";
import {
  computeMetrics,
  type MetricsComputation,
  type TypingMetrics,
} from "../metrics/computeMetrics";
import type { ConsistencyAnalysis } from "../metrics/consistency";
import type { DerivedMetrics } from "../metrics/derived";
import type { EngagementAnalysis } from "../metrics/engagement";
import type { ProgressAnalysis } from "../metrics/progress";
import type { SpeedPoint, SpeedValues } from "../metrics/speed";
import type {
  ActiveSpeedMetrics,
  ResultsConfiguration,
  SpeedWindows,
} from "../metrics/speedFormulas";
import type { FinishedSession } from "../metrics/validateSession";
import { describeCharacters, type CharState } from "./characterStates";
import {
  buildMistakeBreakdown,
  type MistakeBreakdown,
} from "./mistakeBreakdown";
import { analyzeReplay, type ReplayAnalysis } from "./replay";
import { analyzeRhythm, type RhythmAnalysis } from "./rhythm";
import { buildTimelineIndex, type TimelineIndex } from "./timeline";

export interface SpeedAnalysis {
  visible: ActiveSpeedMetrics; // the user's chosen 1-3 metrics: where the graph starts
  windows: SpeedWindows;
  series: SpeedPoint[]; // every metric at every sample, for charts
  summary: SpeedValues; // every metric at the end, for tabs, derived figures and storage
}

export interface AccuracyAnalysis extends AccuracyMetrics {
  /** Every mistake in time order, with transpositions recognised. */
  mistakes: Mistake[];
  breakdown: MistakeBreakdown;
  characterStates: CharState[];
  /** Tests that end on the text show what was never reached. */
  showUntypedCharacters: boolean;
}

/** Client-side view data: never stored, never sent. */
export interface SessionInsights {
  breakdown: MistakeBreakdown;
  characterStates: CharState[];
  showUntypedCharacters: boolean;
  replay: ReplayAnalysis;
  timeline: TimelineIndex;
  rhythm: RhythmAnalysis;
}

/** Everything the result card shows: the metrics plus the view insights. */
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

/** Orchestrates the view data, reusing what the metrics already computed. */
export function buildInsights(
  session: FinishedSession,
  computed: MetricsComputation,
): SessionInsights {
  const { header, body } = session;
  const { mistakes, speed } = computed;

  const timeline = buildTimelineIndex(
    speed.series.map((point) => point.t),
    body.keyEvent,
    mistakes,
    Math.max(body.text.length, body.typed.length),
  );

  return {
    breakdown: buildMistakeBreakdown(mistakes),
    characterStates: body.text
      ? describeCharacters(body.text, body.typed, mistakes)
      : [],
    showUntypedCharacters: header.configuration.completeOn === "textEnd",
    replay: analyzeReplay(session),
    timeline,
    rhythm: analyzeRhythm(body.pauseEvent, timeline),
  };
}

/** Assembles the result card's view of a run from metrics and insights. */
export function analyzeSession(
  session: FinishedSession,
  config: ResultsConfiguration,
): TypingAnalysis {
  const computed = computeMetrics(session, config.speed.windows);
  const insights = buildInsights(session, computed);
  return composeAnalysis(computed, insights, config.speed.visible);
}

function composeAnalysis(
  { metrics, speed, mistakes }: MetricsComputation,
  insights: SessionInsights,
  visible: ActiveSpeedMetrics,
): TypingAnalysis {
  return {
    sessionId: metrics.sessionId,
    startedAt: metrics.startedAt,
    endedAt: metrics.endedAt,
    mode: metrics.mode,
    totals: metrics.totals,
    speed: {
      visible,
      windows: metrics.speed.windows,
      series: speed.series,
      summary: speed.summary,
    },
    accuracy: {
      ...metrics.accuracy,
      mistakes,
      breakdown: insights.breakdown,
      characterStates: insights.characterStates,
      showUntypedCharacters: insights.showUntypedCharacters,
    },
    replay: insights.replay,

    consistency: metrics.consistency,
    engagement: metrics.engagement,
    progress: metrics.progress,
    derived: metrics.derived,
    timeline: insights.timeline,
    rhythm: insights.rhythm,
  };
}

/** The stored record, from a full analysis (no recomputation). */
export const metricsOf = (analysis: TypingAnalysis): TypingMetrics => ({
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
});
