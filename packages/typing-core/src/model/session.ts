import type { EndReason, TypingConfiguration } from "./config";

/**
 * The raw record of one run. This is what a client uploads: the server
 * recomputes every metric from these events instead of trusting totals.
 */

export interface TypingCounters {
  typedChars: number; // gross: every character key typed, mistakes and later-deleted ones included
  errorChars: number; // gross: every wrong key, even if corrected later
  backspaces: number;
  otherKeys: number; // shortcuts and non-character keys
  textChars: number; // net: characters currently in the text (the cursor position)
  correctChars: number; // net: correct characters currently in the text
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
  "extra",
] as const;
export type MistakeType = (typeof MISTAKE_TYPES)[number];

export interface Mistake {
  elapsedMs: number;
  /** Text index; an extra letter sits on its word's last letter. */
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
  /** Position in the raw input (letters and pressed spaces). */
  cursorIndex: number;
  /** The text position the key typed or removed (see alignWords). */
  textIndex: number;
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
