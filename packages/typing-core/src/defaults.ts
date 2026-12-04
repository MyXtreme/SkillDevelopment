import type { TypingConfiguration } from "./model/config";
import type { TypingSession } from "./model/session";

export const PERFORMANCE_THRESHOLDS = {
  REMAINING_BUFFER_THRESHOLD: 40,
  INIT_RENDER_TEXT_LENGTH: 60,
  CPM_TO_WPM_DIVISOR: 5,
  LOOP_TICK_INTERVAL_MS: 1000,
  SPAM_THRESHOLD: 5,
  PAUSE_THRESHOLD_MS: 400,
  AFK_THRESHOLD_MS: 2000,
  MIN_POINT_GAP_MS: 250,
};

/** A "standard word" is five typed characters. */
export const CHARS_PER_WORD = PERFORMANCE_THRESHOLDS.CPM_TO_WPM_DIVISOR;

/** How the results classify typing rhythm, per graph slice (~1s). */
export const RHYTHM_THRESHOLDS = {
  TREND_WINDOW: 3, // slices the current speed is compared against
  TREND_RATIO: 0.15, // +/-15% from that baseline counts as a trend
  ERRATIC_CV: 0.75, // spread of key gaps (std / mean) that reads as uneven
  MIN_SEGMENT_MS: 600, // shorter typing fragments join their neighbour
};

export const DEFAULT_TYPING_CONFIG: TypingConfiguration = {
  duration: 30,
  wordRange: 25,
  completeOn: "timeEnd",
  caretAnimation: false,
  difficulty: {
    punctuation: false,
    numbers: false,
    uppercase: false,
  },
};

const emptySummary = (): TypingSession["body"]["summary"] => ({
  net: {
    totalChars: 0,
    correctChars: 0,
    incorrectChars: 0,
  },
  gross: {
    totalKeyPresses: 0,
    totalBackspaces: 0,
  },
});

export const DEFAULT_TYPING_SESSION: TypingSession = {
  header: {
    id: null,
    startTimestamp: null,
    endTimestamp: null,
    configuration: DEFAULT_TYPING_CONFIG,
    reason: "force-exit",
  },
  body: {
    text: null,
    typed: null,
    pauseEvent: [],
    timeLine: [],
    mistakeEvent: [],
    keyEvent: [],
    summary: emptySummary(),
  },
};

/** A fresh session before the first key; optionally keeps the same text. */
export function createEmptySession(
  configuration: TypingConfiguration,
  text: string | null = null,
): TypingSession {
  return {
    header: {
      id: null,
      startTimestamp: null,
      endTimestamp: null,
      configuration,
      reason: "exit",
    },
    body: {
      text,
      typed: "",
      timeLine: [],
      pauseEvent: [],
      mistakeEvent: [],
      keyEvent: [],
      summary: emptySummary(),
    },
  };
}
