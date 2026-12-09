import { DEFAULT_TYPING_SESSION } from "../defaults";
import type { EndReason, TypingConfiguration } from "../model/config";
import type { TypingSession, TypingSessionHeader } from "../model/session";
import {
  createPauseObserver,
  type PauseObserverCallbacks,
} from "./createPauseObserver";
import { createCounters, summarize } from "./counters";
import { createKeyCapture } from "./keyCapture";
import { createRecordingContext } from "./recordingContext";
import { createTimeline } from "./timeline";
import type { WordKey } from "./wordInput";

export type SessionRecorder = ReturnType<typeof createSessionRecorder>;

/**
 * Records one run. Starts and stops its parts together: key capture, the
 * timeline and the pause observer. The parts never talk to each other; they
 * share one clock and the counters through the recording context.
 */
export function createSessionRecorder(
  sessionConfig: TypingConfiguration | null,
  pauseCallbacks: PauseObserverCallbacks = {},
) {
  const context = createRecordingContext();
  const keys = createKeyCapture(context);
  const timeline = createTimeline(context);
  const pauses = createPauseObserver(context.clock, pauseCallbacks);

  let typingSessionID: string | null = null;
  let recording = false;

  let sessionHeader: TypingSessionHeader = { ...DEFAULT_TYPING_SESSION.header };
  if (sessionConfig) sessionHeader.configuration = sessionConfig;

  /**
   * Starts a run. Pass the configuration in effect when typing begins: the
   * user may change settings between creating the recorder and the first key.
   */
  const start = (configuration?: TypingConfiguration) => {
    if (typingSessionID !== null || recording) {
      console.warn("recorder starting for second time");
    }
    if (configuration) sessionHeader = { ...sessionHeader, configuration };
    context.clock.start();
    context.counters = createCounters();
    keys.reset();
    pauses.start();
    timeline.start();
    typingSessionID = crypto.randomUUID();
    recording = true;
  };

  /**
   * Records a key, already resolved against the words (see resolveWordKey),
   * and counts it as activity for the pause observer. Returns true when the
   * key must not change the typed input.
   */
  const capture = (
    key: string,
    wordKey: WordKey,
    cursorIndex: number,
  ): boolean => {
    if (!recording) return wordKey.kind === "ignore";
    const blocked = keys.capture(key, wordKey, cursorIndex);
    pauses.recordActivity();
    return blocked;
  };

  /** A shortcut or non-character key: counted, never typed, not activity. */
  const countOtherKey = () => {
    if (recording) keys.countOtherKey();
  };

  /** Ends the run with a last snapshot and returns the finished record. */
  const stop = (reason: EndReason, text: string, typed: string): TypingSession => {
    if (!recording || typingSessionID === null) {
      throw Error("typing session recording is never started");
    }
    timeline.tick();
    timeline.stop();
    const pauseEvent = pauses.stop();
    context.clock.stop();
    recording = false;

    sessionHeader = {
      ...sessionHeader,
      id: typingSessionID,
      startTimestamp: context.clock.startWallTime,
      endTimestamp: context.clock.wallNow(),
      reason,
    };
    const { keyEvent, mistakeEvent } = keys.events();

    return {
      header: sessionHeader,
      body: {
        typed,
        text,
        summary: summarize(context.counters),
        timeLine: timeline.snapshots(),

        pauseEvent,
        mistakeEvent,
        keyEvent,
      },
    };
  };

  /**
   * Drops a run that never finished (the screen went away mid-run): stops
   * every timer and builds no record. Safe before start or after stop.
   */
  const abort = () => {
    timeline.stop();
    pauses.cancel();
    context.clock.stop();
    recording = false;
  };

  return {
    get recording() {
      return recording;
    },
    get typingSessionID() {
      return typingSessionID;
    },
    elapsedMs: context.clock.elapsedMs,
    start,
    capture,
    countOtherKey,
    stop,
    abort,
  };
}
