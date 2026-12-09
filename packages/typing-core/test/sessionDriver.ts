/**
 * Test-only driver: replays a scripted key sequence through the recorder
 * exactly like the engine hook does, on fake timers.
 */
import { vi } from "vitest";
import {
  DEFAULT_TYPING_CONFIG,
  createSessionRecorder,
  completesText,
  resolveWordKey,
  type CompletionType,
  type TypingConfiguration,
  type TypingSession,
} from "../src";

export interface ScriptedKey {
  /** Milliseconds after the previous key (the first key starts the run). */
  gap: number;
  key: string;
}

export interface Scenario {
  name: string;
  text: string;
  keys: ScriptedKey[];
  completeOn: CompletionType;
  duration?: number;
}

/** Spreads a string into keys typed at a fixed rhythm. */
export const typeOut = (chars: string, gap = 150): ScriptedKey[] =>
  [...chars].map((key) => ({ gap, key }));

export function runScenario(scenario: Scenario): TypingSession {
  const config: TypingConfiguration = {
    ...DEFAULT_TYPING_CONFIG,
    completeOn: scenario.completeOn,
    duration: scenario.duration ?? DEFAULT_TYPING_CONFIG.duration,
  };
  const recorder = createSessionRecorder(config);
  const { text } = scenario;
  let typed = "";
  let finished: TypingSession | null = null;

  const finish = (reason: "timeEnd" | "textEnd") => {
    if (finished) return;
    finished = recorder.stop(reason, text, typed);
  };

  for (const [index, { gap, key }] of scenario.keys.entries()) {
    if (index > 0) vi.advanceTimersByTime(gap);
    if (finished) break;
    if (
      config.completeOn === "timeEnd" &&
      recorder.recording &&
      recorder.elapsedMs() >= config.duration * 1000
    ) {
      finish("timeEnd");
      break;
    }

    const cursor = typed.length;
    const wordKey = resolveWordKey(text, typed, key);
    if (!recorder.recording) {
      if (wordKey.kind !== "letter" && wordKey.kind !== "extra") continue;
      recorder.start();
      if (config.completeOn === "timeEnd") {
        setTimeout(() => finish("timeEnd"), config.duration * 1000);
      }
    }
    const blocked = recorder.capture(key, wordKey, cursor);
    if (blocked) continue;

    if (key === "Backspace") {
      typed = typed.slice(0, -1);
    } else {
      typed += key;
      if (
        config.completeOn === "textEnd" &&
        (completesText(text, typed) ||
          (wordKey.kind === "space" && wordKey.lastWord))
      ) {
        finish("textEnd");
      }
    }
  }

  if (!finished && config.completeOn === "timeEnd") {
    vi.advanceTimersByTime(config.duration * 1000);
  }
  if (!finished) finish(config.completeOn);
  return finished as unknown as TypingSession;
}
