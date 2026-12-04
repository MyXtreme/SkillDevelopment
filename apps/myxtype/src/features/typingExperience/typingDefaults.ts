import {
  type TypingConfiguration,
  type TypingSession,
} from "./context/TypingContext";
import type { ProgressAppearance } from "./typingControls/ProgressDisplay";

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

/** How the results classify typing rhythm, per graph slice (~1s). */
export const RHYTHM_THRESHOLDS = {
  TREND_WINDOW: 3, // slices the current speed is compared against
  TREND_RATIO: 0.15, // +/-15% from that baseline counts as a trend
  ERRATIC_CV: 0.75, // spread of key gaps (std / mean) that reads as uneven
  MIN_SEGMENT_MS: 600, // shorter typing fragments join their neighbour
};

export const MEASURE_CONFIG_OPTIONS = {
  DURATION_OPTIONS: [15, 30, 60],
  WORD_RANGE_OPTIONS: [25, 50, 100],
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

    summary: {
      net: {
        totalChars: 0,
        correctChars: 0,
        incorrectChars: 0,
      },
      gross: {
        totalBackspaces: 0,
        totalKeyPresses: 0,
      },
    },
  },
};

export const DEFAULT_PROGRESS_APPEARANCE: ProgressAppearance = {
  variant: "number",
  direction: "shrink",
};
