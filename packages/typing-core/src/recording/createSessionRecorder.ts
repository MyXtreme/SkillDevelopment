import { DEFAULT_TYPING_SESSION } from "../defaults";
import type { EndReason, TypingConfiguration } from "../model/config";
import type {
  KeyAction,
  KeyStroke,
  Mistake,
  PauseSegment,
  TimeLineSnapshot,
  TypingSession,
  TypingSessionHeader,
} from "../model/session";
import { classifyKeystroke, initialStreakState } from "./classifyKeystroke";
import {
  countDelete,
  countInsert,
  countOtherKey,
  countSpace,
  createCounters,
  summarize,
  type TextDelta,
} from "./counters";
import type { WordKey } from "./wordInput";

export type SessionRecorder = ReturnType<typeof createSessionRecorder>;

/**
 * Records one run as raw events. It owns the clock and the event lists; what
 * a key means is decided by classifyKeystroke and the counter transitions.
 */
export function createSessionRecorder(
  sessionConfig: TypingConfiguration | null,
) {
  let timeLine: TimeLineSnapshot[] = [];
  let mistakeEvent: Mistake[] = [];
  let keyEvent: KeyStroke[] = [];
  /** What every raw character currently typed added to the text, for undo. */
  let typedDeltas: TextDelta[] = [];

  let startTime: number | null = null;
  let startWallTime: number | null = null;
  let lastTickTime: number | null = null;
  let typingSessionID: string | null = null;
  let recording = false;

  let streakState = initialStreakState();
  let counters = createCounters();

  let sessionHeader: TypingSessionHeader = { ...DEFAULT_TYPING_SESSION.header };
  if (sessionConfig) sessionHeader.configuration = sessionConfig;

  const assertRecording = () => {
    if (
      startTime === null ||
      lastTickTime === null ||
      typingSessionID === null ||
      !recording
    ) {
      throw Error("typing session recording is never started");
    }
  };

  /**
   * Starts a run. Pass the configuration in effect when typing begins: the
   * user may change settings between creating the recorder and the first key.
   */
  const start = (configuration?: TypingConfiguration) => {
    if (startTime !== null || startWallTime !== null || recording) {
      console.warn("recorder starting for second time");
    }
    if (configuration) sessionHeader = { ...sessionHeader, configuration };
    startTime = performance.now();
    lastTickTime = startTime;
    startWallTime = Date.now();
    recording = true;
    streakState = initialStreakState();
    counters = createCounters();

    timeLine = [];
    mistakeEvent = [];
    keyEvent = [];
    typedDeltas = [];
    typingSessionID = crypto.randomUUID();
  };

  const getElapsedMs = () =>
    startTime === null ? 0 : performance.now() - startTime;

  /** Snapshots the counters; the engine calls it once a second. */
  const tick = (): TimeLineSnapshot => {
    assertRecording();
    const now = performance.now();
    const totalElapsedTimeMs = now - startTime!;
    const deltaTimeMs = now - lastTickTime!;
    lastTickTime = now;
    const snapshot: TimeLineSnapshot = {
      timeStamp: Date.now(),
      elapsedTimeMs: Math.round(totalElapsedTimeMs),
      deltaTimeMs,
      ...counters,
    };
    timeLine.push(snapshot);
    return snapshot;
  };

  const countOther = () => {
    if (recording) counters = countOtherKey(counters);
  };

  /**
   * Records a key, already resolved against the words (see resolveWordKey).
   * Returns true when the key must not change the typed input: ignored and
   * blocked keys are counted but never typed.
   */
  const capture = (
    key: string,
    wordKey: WordKey,
    cursorIndex: number,
  ): boolean => {
    if (startTime === null || typingSessionID === null || !recording) {
      return wordKey.kind === "ignore";
    }

    const timestamp = Date.now();
    const elapsedMs = Math.round(getElapsedMs());
    const stroke = (action: KeyAction, textIndex: number, correct: boolean | null) =>
      keyEvent.push({ timestamp, elapsedMs, key, cursorIndex, textIndex, action, correct });
    const mistake = (
      type: Mistake["type"],
      index: number,
      typedCharacter: string,
      expectedCharacter: string,
    ) =>
      mistakeEvent.push({ elapsedMs, index, type, typedCharacter, expectedCharacter });

    switch (wordKey.kind) {
      case "ignore":
        // A space before any letter, or text that has run out: counted like
        // any other non-typing key. A backspace that removes nothing is
        // still a backspace.
        counters =
          key === "Backspace"
            ? countDelete(counters, undefined)
            : countOtherKey(counters);
        return true;

      case "delete":
        stroke("delete", wordKey.textIndex, null);
        counters = countDelete(counters, typedDeltas.pop());
        streakState = initialStreakState();
        return false;

      case "space": {
        for (const { index, expected } of wordKey.skipped) {
          mistake("miss", index, " ", expected);
        }
        const spaced = countSpace(counters, wordKey.skipped.length);
        counters = spaced.counters;
        typedDeltas.push(spaced.delta);
        streakState = initialStreakState();
        stroke("insert", wordKey.textIndex, true);
        return false;
      }

      case "extra": {
        counters = countInsert(counters, false, wordKey.blocked);
        streakState = initialStreakState();
        if (wordKey.blocked) return true;
        mistake("extra", wordKey.textIndex, key, "");
        typedDeltas.push({ textChars: 1, correctChars: 0 });
        stroke("insert", wordKey.textIndex, false);
        return false;
      }

      case "letter": {
        const { type, shouldBlock, nextState } = classifyKeystroke(
          key,
          wordKey.expected,
          streakState,
        );
        streakState = nextState;
        const isCorrect = type === null;
        counters = countInsert(counters, isCorrect, shouldBlock);
        if (type !== null) {
          mistake(type, wordKey.textIndex, key, wordKey.expected);
        }
        if (shouldBlock) return true;
        typedDeltas.push({ textChars: 1, correctChars: isCorrect ? 1 : 0 });
        stroke("insert", wordKey.textIndex, isCorrect);
        return false;
      }
    }
  };

  /** Ends the run and returns the finished session record. */
  const stop = (
    reason: EndReason,
    text: string,
    typed: string,
    pauseEvent: PauseSegment[],
  ): TypingSession => {
    assertRecording();
    recording = false;
    sessionHeader = {
      ...sessionHeader,
      id: typingSessionID,
      startTimestamp: startWallTime,
      endTimestamp: Date.now(),
      reason,
    };

    return {
      header: sessionHeader,
      body: {
        typed,
        text,
        summary: summarize(counters),
        timeLine,

        pauseEvent,
        mistakeEvent,
        keyEvent,
      },
    };
  };

  return {
    get recording() {
      return recording;
    },
    get typingSessionID() {
      return typingSessionID;
    },
    start,
    getElapsedMs,
    tick,
    countOtherKey: countOther,
    capture,
    stop,
  };
}
