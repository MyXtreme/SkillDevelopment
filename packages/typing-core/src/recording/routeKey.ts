import type { TypingConfiguration, TypingStatus } from "../model/config";

/** What a key press means for the run, before it is recorded. */
export type KeyIntent =
  | "ignore" // the run is over
  | "otherKey" // a shortcut or a non-character key: counted, never typed
  | "timeUp" // a timed run is already past its duration
  | "delete"
  | "insert";

export interface KeyPress {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

export interface KeyContext {
  status: TypingStatus;
  recording: boolean;
  elapsedMs: number;
  config: Pick<TypingConfiguration, "completeOn" | "duration">;
}

/** Decides what a key press means; recording and typing come after. */
export function routeKey(press: KeyPress, context: KeyContext): KeyIntent {
  if (context.status === "finished") return "ignore";
  if (press.ctrlKey || press.altKey || press.metaKey) return "otherKey";

  const isBackspace = press.key === "Backspace";
  if (!isBackspace && [...press.key].length !== 1) return "otherKey";

  if (
    context.config.completeOn === "timeEnd" &&
    context.recording &&
    context.elapsedMs >= context.config.duration * 1000
  ) {
    return "timeUp";
  }
  return isBackspace ? "delete" : "insert";
}
