import type { EndReason, TypingSession } from "../context/TypingContext";
import { speedBetween, toSamples } from "./speed/speedAnalyzer";
import { SPEED_METRICS } from "./speed/speedMetrics";

// Domains small enough to share a file. When one grows or gets a visual of
// its own, it moves into its own folder, like speed/ and accuracy/.

// ---------------------------------------------------------------------------
// Consistency
// ---------------------------------------------------------------------------

// Intervals shorter than this say nothing about typing rhythm.
const MIN_INTERVAL_MS = 500;

export interface ConsistencyAnalysis {
  score: number; // 0..100, 100 = perfectly steady
  variance: number;
  meanWpm: number; // mean of the momentary (per-tick) net speeds
  peakWpm: number;
  intervals: number; // how many momentary speeds were measured
}

export function analyzeConsistency(
  session: TypingSession,
): ConsistencyAnalysis {
  const samples = toSamples(session);

  let sum = 0;
  let sumSquares = 0;
  let peakWpm = 0;
  let intervals = 0;

  for (let i = 1; i < samples.length; i++) {
    const from = samples[i - 1];
    const to = samples[i];
    if (to.elapsedMs - from.elapsedMs < MIN_INTERVAL_MS) continue;
    const momentary = speedBetween(SPEED_METRICS.wpm, from, to);
    sum += momentary;
    sumSquares += momentary * momentary;
    if (momentary > peakWpm) peakWpm = momentary;
    intervals++;
  }

  const meanWpm = intervals > 0 ? sum / intervals : 0;
  const variance =
    intervals > 1 ? Math.max(0, sumSquares / intervals - meanWpm * meanWpm) : 0;
  const score =
    meanWpm > 0 ? Math.max(0, 100 * (1 - Math.sqrt(variance) / meanWpm)) : 100;

  return { score, variance, meanWpm, peakWpm, intervals };
}

// ---------------------------------------------------------------------------
// Engagement
// ---------------------------------------------------------------------------

export interface EngagementAnalysis {
  pauseMs: number; // time in short pauses
  afkMs: number; // time away from the keyboard
  pauseCount: number;
  averagePauseMs: number;
}

export function analyzeEngagement(session: TypingSession): EngagementAnalysis {
  let pauseMs = 0;
  let afkMs = 0;
  const { pauseEvent } = session.body;

  for (const segment of pauseEvent) {
    const duration = segment.durationMs ?? 0;
    if (segment.type === "afk") afkMs += duration;
    else pauseMs += duration;
  }

  const pauseCount = pauseEvent.length;
  return {
    pauseMs,
    afkMs,
    pauseCount,
    averagePauseMs: pauseCount > 0 ? (pauseMs + afkMs) / pauseCount : 0,
  };
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

export interface ProgressAnalysis {
  reason: EndReason;
  completed: boolean; // ended by reaching its goal, not by quitting
  durationMs: number; // the duration every speed was measured over
  typedChars: number; // characters in the text at the end
  completion: number; // 0..1 toward the goal of this test mode
}

export function analyzeProgress(session: TypingSession): ProgressAnalysis {
  const { header, body } = session;
  const samples = toSamples(session);
  const final = samples[samples.length - 1];

  const completed = header.reason === "timeEnd" || header.reason === "textEnd";
  const { completeOn, duration } = header.configuration;
  const goal =
    completeOn === "textEnd" ? (body.text?.length ?? 0) : duration * 1000;
  const reached = completeOn === "textEnd" ? final.textChars : final.elapsedMs;

  return {
    reason: header.reason,
    completed,
    durationMs: final.elapsedMs,
    typedChars: final.textChars,
    completion: goal > 0 ? Math.min(reached / goal, 1) : completed ? 1 : 0,
  };
}
