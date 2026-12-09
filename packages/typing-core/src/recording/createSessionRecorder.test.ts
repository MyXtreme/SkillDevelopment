import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_TYPING_CONFIG } from "../defaults";
import { createSessionRecorder } from "./createSessionRecorder";
import { createSessionClock } from "./sessionClock";
import { resolveWordKey } from "./wordInput";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("createSessionClock", () => {
  it("reads 0 before the start, then runs, then freezes at stop", () => {
    const clock = createSessionClock();
    expect(clock.elapsedMs()).toBe(0);
    expect(clock.running).toBe(false);

    clock.start();
    vi.advanceTimersByTime(1500);
    expect(clock.elapsedMs()).toBe(1500);
    expect(clock.running).toBe(true);

    clock.stop();
    vi.advanceTimersByTime(1000);
    expect(clock.elapsedMs()).toBe(1500);
    expect(clock.running).toBe(false);
  });
});

describe("createSessionRecorder", () => {
  const TEXT = "abc def";
  const type = (
    recorder: ReturnType<typeof createSessionRecorder>,
    typed: string,
    key: string,
  ) => recorder.capture(key, resolveWordKey(TEXT, typed, key), typed.length);

  it("snapshots the timeline every second on its own, plus one at stop", () => {
    const recorder = createSessionRecorder(DEFAULT_TYPING_CONFIG);
    recorder.start();
    type(recorder, "", "a");
    vi.advanceTimersByTime(3500);

    const session = recorder.stop("textEnd", TEXT, "a");
    expect(session.body.timeLine.map((s) => s.elapsedTimeMs)).toEqual([
      1000, 2000, 3000, 3500,
    ]);
    expect(session.body.timeLine.at(-1)?.deltaTimeMs).toBe(500);
    expect(session.body.timeLine.every((s) => s.typedChars === 1)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("closes the open pause at stop and stamps every part with one clock", () => {
    const recorder = createSessionRecorder(DEFAULT_TYPING_CONFIG);
    recorder.start();
    vi.advanceTimersByTime(200);
    type(recorder, "", "a");
    vi.advanceTimersByTime(2600);

    const session = recorder.stop("textEnd", TEXT, "a");
    expect(session.body.keyEvent[0].elapsedMs).toBe(200);
    expect(session.body.pauseEvent).toEqual([
      { startElapsedMs: 600, endElapsedMs: 2800, durationMs: 2200, type: "afk" },
    ]);
    expect(recorder.elapsedMs()).toBe(2800);
  });

  it("ignores keys before the start", () => {
    const recorder = createSessionRecorder(DEFAULT_TYPING_CONFIG);
    expect(type(recorder, "", "a")).toBe(false);
    expect(() => recorder.stop("textEnd", TEXT, "")).toThrow();
  });

  it("abort stops every timer without calling back or building a record", () => {
    const onAfkStart = vi.fn();
    const onResume = vi.fn();
    const recorder = createSessionRecorder(DEFAULT_TYPING_CONFIG, {
      onAfkStart,
      onResume,
    });
    recorder.abort(); // before the start (StrictMode cleanup): harmless
    recorder.start();
    type(recorder, "", "a");
    vi.advanceTimersByTime(500); // a pause is open

    recorder.abort();
    expect(recorder.recording).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5000);
    expect(onAfkStart).not.toHaveBeenCalled();
    expect(onResume).not.toHaveBeenCalled();
  });
});
