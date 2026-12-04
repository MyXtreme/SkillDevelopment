/**
 * Test-only driver: replays a scripted key sequence through the recorder and
 * pause observer exactly like the engine hook does, on fake timers.
 */
import { vi } from "vitest";
import {
  DEFAULT_TYPING_CONFIG,
} from "../typingDefaults";
import type {
  CompletionType,
  TypingConfiguration,
  TypingSession,
} from "../context/TypingContext";
import { createTypingSessionRecorder } from "../typingDisplay/engine/typingRecorderFactory";
import { createTypingPauseObserver } from "../typingDisplay/engine/typingObserverFactory";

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

const TICK_MS = 1000;

/** Spreads a string into keys typed at a fixed rhythm. */
export const typeOut = (chars: string, gap = 150): ScriptedKey[] =>
  [...chars].map((key) => ({ gap, key }));

export function runScenario(scenario: Scenario): TypingSession {
  const config: TypingConfiguration = {
    ...DEFAULT_TYPING_CONFIG,
    completeOn: scenario.completeOn,
    duration: scenario.duration ?? DEFAULT_TYPING_CONFIG.duration,
  };
  const recorder = createTypingSessionRecorder(config);
  const pauses = createTypingPauseObserver(() => recorder.getElapsedMs());
  const { text } = scenario;
  let typed = "";
  let interval: ReturnType<typeof setInterval> | null = null;
  let finished: TypingSession | null = null;

  const finish = (reason: "timeEnd" | "textEnd") => {
    if (finished) return;
    if (interval) clearInterval(interval);
    recorder.tick();
    finished = recorder.stop(reason, text, typed, pauses.stop());
  };

  for (const [index, { gap, key }] of scenario.keys.entries()) {
    if (index > 0) vi.advanceTimersByTime(gap);
    if (finished) break;
    if (
      config.completeOn === "timeEnd" &&
      recorder.recording &&
      recorder.getElapsedMs() >= config.duration * 1000
    ) {
      finish("timeEnd");
      break;
    }

    const cursor = typed.length;
    if (!recorder.recording) {
      recorder.start();
      pauses.start();
      interval = setInterval(() => recorder.tick(), TICK_MS);
      if (config.completeOn === "timeEnd") {
        setTimeout(() => finish("timeEnd"), config.duration * 1000);
      }
    }
    const blocked = recorder.capture(key, text[cursor] ?? null, cursor);
    pauses.recordActivity();
    if (blocked) continue;

    if (key === "Backspace") {
      if (cursor > 0) typed = typed.slice(0, -1);
    } else {
      typed += key;
      if (config.completeOn === "textEnd" && typed.length >= text.length) {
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
