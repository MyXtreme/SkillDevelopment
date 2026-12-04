import type { EndReason } from "../model/config";
import type { TypingSessionHeader } from "../model/session";
import type { SpeedSample } from "./samples";

export interface ProgressAnalysis {
  reason: EndReason;
  completed: boolean; // ended by reaching its goal, not by quitting
  durationMs: number; // the duration every speed was measured over
  typedChars: number; // characters in the text at the end
  completion: number; // 0..1 toward the goal of this test mode
}

/** How far the run got toward its goal (time or text). */
export function analyzeProgress(
  header: TypingSessionHeader,
  textLength: number,
  final: SpeedSample,
): ProgressAnalysis {
  const completed = header.reason === "timeEnd" || header.reason === "textEnd";
  const { completeOn, duration } = header.configuration;
  const goal = completeOn === "textEnd" ? textLength : duration * 1000;
  const reached = completeOn === "textEnd" ? final.textChars : final.elapsedMs;

  return {
    reason: header.reason,
    completed,
    durationMs: final.elapsedMs,
    typedChars: final.textChars,
    completion: goal > 0 ? Math.min(reached / goal, 1) : completed ? 1 : 0,
  };
}
