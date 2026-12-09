import type { TypingCounters } from "../model/session";
import { createCounters } from "./counters";
import { createSessionClock, type SessionClock } from "./sessionClock";

/**
 * The one place the recording parts share: the clock every part reads, and
 * the counters key capture writes and the timeline snapshots.
 */
export interface RecordingContext {
  readonly clock: SessionClock;
  counters: TypingCounters;
}

export const createRecordingContext = (): RecordingContext => ({
  clock: createSessionClock(),
  counters: createCounters(),
});
