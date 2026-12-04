import type { EndReason, TypingConfiguration } from "./config";

/**
 * The raw record of one run. This is what a client uploads: the server
 * recomputes every metric from these events instead of trusting totals.
 */

export interface TypingCounters {
  typedChars: number; // all keys pressed, mistakes included. gross
  errorChars: number; // errors even if they corrected. gross
  backspaces: number;
  otherKeys: number; // modifier or any other key
  textChars: number; // on cursor index text. net
  correctChars: number; // current correct. net
}

export interface TimeLineSnapshot extends TypingCounters {
  timeStamp: number;
  elapsedTimeMs: number;
  deltaTimeMs: number;
}

/** Domain order: tie-breaks and tallies follow it (the palette mirrors it). */
export const MISTAKE_TYPES = [
  "incorrect",
  "transposed",
  "miss",
  "doubleTap",
  "repeated",
  "spam",
] as const;
export type MistakeType = (typeof MISTAKE_TYPES)[number];

export interface Mistake {
  elapsedMs: number;
  index: number;
  type: MistakeType;
  typedCharacter: string;
  expectedCharacter: string;
}

export type KeyAction = "shortcut" | "delete" | "insert";

export interface KeyStroke {
  timestamp: number;
  elapsedMs: number;
  key: string;
  cursorIndex: number;
  action: KeyAction;
  correct: boolean | null;
}

export type PauseType = "pause" | "afk";

export interface PauseSegment {
  startElapsedMs: number;
  endElapsedMs: number | null;
  durationMs: number | null;
  type: PauseType;
}

export interface TypingSessionSummary {
  net: {
    totalChars: number;
    correctChars: number;
    incorrectChars: number;
  };
  gross: {
    totalKeyPresses: number;
    totalBackspaces: number;
  };
}

export interface TypingSessionHeader {
  id: string | null;
  startTimestamp: number | null;
  endTimestamp: number | null;
  configuration: TypingConfiguration;
  reason: EndReason;
}

export interface TypingSessionBody {
  text: string | null;
  typed: string | null;

  timeLine: TimeLineSnapshot[];
  pauseEvent: PauseSegment[];
  mistakeEvent: Mistake[];
  keyEvent: KeyStroke[];

  summary: TypingSessionSummary;
}

export type TypingSession = {
  header: TypingSessionHeader;
  body: TypingSessionBody;
};
