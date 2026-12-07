/**
 * @myx/typing-core: the MyXtype domain, free of any UI framework.
 *
 * - model/      session, events and configuration types
 * - text/       practice text generation and word boundaries
 * - recording/  turns key presses into a session record
 * - metrics/    AUTHORITATIVE numbers, mirrored by the API (Go)
 * - insights/   client-only view data built on top of the metrics
 */

// Model
export * from "./model";
export {
  PERFORMANCE_THRESHOLDS,
  RHYTHM_THRESHOLDS,
  CHARS_PER_WORD,
  DEFAULT_TYPING_CONFIG,
  DEFAULT_TYPING_SESSION,
  createEmptySession,
} from "./defaults";

// Text
export { generateText, type TextOptions } from "./text/generateText";
export { findWordEnds, countWordsCompleted } from "./text/wordBoundaries";
export {
  alignWords,
  textWords,
  typedWords,
  type AlignedCaret,
  type AlignedChar,
  type TextWord,
  type WordAlignment,
} from "./text/alignWords";

// Recording
export {
  createSessionRecorder,
  type SessionRecorder,
} from "./recording/createSessionRecorder";
export {
  createPauseObserver,
  type PauseObserver,
  type PauseObserverCallbacks,
} from "./recording/createPauseObserver";
export {
  classifyKeystroke,
  initialStreakState,
  type ClassifyResult,
  type MistakeStreakState,
} from "./recording/classifyKeystroke";

export {
  resolveWordKey,
  completesText,
  MAX_EXTRAS_PER_WORD,
  type SkippedLetter,
  type WordKey,
} from "./recording/wordInput";
export {
  routeKey,
  type KeyContext,
  type KeyIntent,
  type KeyPress,
} from "./recording/routeKey";

// Metrics (authoritative)
export {
  validateSession,
  type FinishedSession,
  type SessionCheck,
  type SessionProblem,
} from "./metrics/validateSession";
export {
  computeMetrics,
  type MetricsComputation,
  type TypingMetrics,
} from "./metrics/computeMetrics";
export {
  SPEED_METRICS,
  SPEED_METRIC_IDS,
  DEFAULT_SPEED_METRICS_CONFIG,
  DEFAULT_RESULTS_CONFIGURATION,
  speedBetween,
  accuracyBetween,
  type AccuracyMode,
  type ActiveSpeedMetrics,
  type ResultsConfiguration,
  type SpeedFormula,
  type SpeedMetricDef,
  type SpeedMetricId,
  type SpeedMetricsConfig,
  type SpeedScope,
  type SpeedUnit,
  type SpeedWindows,
} from "./metrics/speedFormulas";
export { toSamples, ORIGIN_SAMPLE, type SpeedSample } from "./metrics/samples";
export type { SpeedPoint, SpeedValues, SpeedResult } from "./metrics/speed";
export type { AccuracyErrors, AccuracyMetrics } from "./metrics/accuracy";
export type { ConsistencyAnalysis } from "./metrics/consistency";
export type { EngagementAnalysis } from "./metrics/engagement";
export type { ProgressAnalysis } from "./metrics/progress";
export type { DerivedMetrics } from "./metrics/derived";
export { detectTranspositions } from "./metrics/transpositions";

// Insights (client view)
export {
  analyzeSession,
  buildInsights,
  metricsOf,
  type AccuracyAnalysis,
  type SessionInsights,
  type SpeedAnalysis,
  type TypingAnalysis,
} from "./insights/analyzeSession";
export {
  describeCharacters,
  type CharState,
  type CharStatus,
} from "./insights/characterStates";
export {
  buildMistakeBreakdown,
  countUnits,
  dominantType,
  type MistakeBreakdown,
  type MistakeTally,
} from "./insights/mistakeBreakdown";
export {
  analyzeReplay,
  type ReplayAnalysis,
  type ReplayFrame,
} from "./insights/replay";
export {
  buildTimelineIndex,
  sliceForChar,
  type TimelineIndex,
  type TimelineSlice,
} from "./insights/timeline";
export {
  analyzeRhythm,
  RHYTHM_TYPES,
  type RhythmAnalysis,
  type RhythmSegment,
  type RhythmType,
} from "./insights/rhythm";
