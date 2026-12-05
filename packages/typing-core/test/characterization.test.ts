/**
 * Golden snapshots of the whole analysis pipeline. Refactors must keep these
 * byte-identical; intentional metric changes update them in their own commit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_RESULTS_CONFIGURATION,
  analyzeSession,
  computeMetrics,
  metricsOf,
  validateSession,
} from "../src";
import { runScenario, typeOut, type Scenario } from "./sessionDriver";

const TEXT = "the quick brown fox jumps over the lazy dog";
const SPAM_TEXT = "a misunderstanding happened today";

const scenarios: Scenario[] = [
  {
    name: "clean-text-end",
    text: TEXT,
    completeOn: "textEnd",
    keys: typeOut(TEXT),
  },
  {
    name: "typos-uncorrected",
    text: TEXT,
    completeOn: "textEnd",
    keys: typeOut("the quixk brown fox jimps over the lazy dpg"),
  },
  {
    name: "backspace-corrections",
    text: TEXT,
    completeOn: "textEnd",
    keys: [
      ...typeOut("the quix"),
      { gap: 200, key: "Backspace" },
      ...typeOut("ck brown fpx"),
      { gap: 180, key: "Backspace" },
      { gap: 180, key: "Backspace" },
      ...typeOut("ox jumps over the lazy dog"),
    ],
  },
  {
    // Spam needs a word long enough to hold the streak: past a word's end
    // the keys are extras instead.
    name: "spam-blocked",
    text: SPAM_TEXT,
    completeOn: "textEnd",
    keys: [
      ...typeOut("a m"),
      ...typeOut("zzzzzzzz", 60),
      ...Array.from({ length: 5 }, () => ({ gap: 120, key: "Backspace" })),
      ...typeOut("isunderstanding happened today"),
    ],
  },
  {
    name: "transposed-miss-doubletap",
    text: TEXT,
    completeOn: "textEnd",
    // "quic" + space misses the k; the second space is ignored.
    keys: typeOut("teh quic  brown fox jjmps over the lazy dog"),
  },
  {
    name: "extras-and-early-space",
    text: TEXT,
    completeOn: "textEnd",
    keys: [
      ...typeOut("thee quickk bro fox"),
      { gap: 200, key: "Backspace" },
      ...typeOut("x jumps ovr the lazy dog"),
    ],
  },
  {
    name: "pause-and-afk",
    text: TEXT,
    completeOn: "textEnd",
    keys: [
      ...typeOut("the quick "),
      { gap: 700, key: "b" },
      ...typeOut("rown fox "),
      { gap: 2600, key: "j" },
      ...typeOut("umps over the lazy dog"),
    ],
  },
  {
    name: "time-end",
    text: TEXT + " " + TEXT,
    completeOn: "timeEnd",
    duration: 5,
    keys: typeOut(TEXT + " " + TEXT, 140),
  },
];

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") });
  (globalThis as { window?: unknown }).window ??= globalThis;
  let id = 0;
  vi.spyOn(crypto, "randomUUID").mockImplementation(
    () => `00000000-0000-4000-8000-${String(++id).padStart(12, "0")}` as `${string}-${string}-${string}-${string}-${string}`,
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("analysis pipeline (golden)", () => {
  it.each(scenarios.map((s) => [s.name, s] as const))(
    "%s",
    async (name, scenario) => {
      const session = runScenario(scenario);
      const check = validateSession(session, "finished");
      expect(check.valid).toBe(true);
      if (!check.valid) return;

      const analysis = analyzeSession(
        check.session,
        DEFAULT_RESULTS_CONFIGURATION,
      );
      const metrics = metricsOf(analysis);
      // The authoritative path must agree with the view path exactly.
      expect(
        computeMetrics(check.session, DEFAULT_RESULTS_CONFIGURATION.speed.windows)
          .metrics,
      ).toEqual(metrics);

      await expect(JSON.stringify(session, null, 2)).toMatchFileSnapshot(
        `./fixtures/${name}.session.json`,
      );
      await expect(JSON.stringify(metrics, null, 2)).toMatchFileSnapshot(
        `./fixtures/${name}.metrics.json`,
      );
      await expect(JSON.stringify(analysis, null, 2)).toMatchFileSnapshot(
        `./fixtures/${name}.analysis.json`,
      );
    },
  );
});
