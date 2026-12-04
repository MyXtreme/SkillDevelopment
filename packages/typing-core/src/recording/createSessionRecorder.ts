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
  createCounters,
  summarize,
} from "./counters";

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
  /** Correctness of every character currently in the text, for undo. */
  let typedCorrectness: boolean[] = [];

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
    typedCorrectness = [];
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
   * Records a key at the cursor. Returns true when the key must not reach
   * the text (spam past the threshold).
   */
  const capture = (
    key: string,
    expectedChar: string | null,
    cursorIndex: number,
  ): boolean => {
    if (startTime === null || typingSessionID === null || !recording) {
      return false;
    }

    const timestamp = Date.now();
    const elapsedMs = Math.round(getElapsedMs());
    const action: KeyAction = key === "Backspace" ? "delete" : "insert";

    if (action === "delete") {
      keyEvent.push({
        timestamp,
        elapsedMs,
        key,
        cursorIndex,
        action,
        correct: null,
      });
      counters = countDelete(counters, typedCorrectness.pop());
      streakState = initialStreakState();
      return false;
    }

    const { type, shouldBlock, nextState } = classifyKeystroke(
      key,
      expectedChar,
      streakState,
    );
    streakState = nextState;
    const isCorrect = type === null;
    counters = countInsert(counters, isCorrect, shouldBlock);

    if (type !== null) {
      mistakeEvent.push({
        elapsedMs,
        index: cursorIndex,
        type,
        typedCharacter: key,
        expectedCharacter: expectedChar ?? "",
      });
    }
    if (shouldBlock) return true;

    typedCorrectness.push(isCorrect);
    keyEvent.push({
      timestamp,
      elapsedMs,
      key,
      cursorIndex,
      action,
      correct: isCorrect,
    });
    return false;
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
