// @vitest-environment jsdom
/**
 * End-to-end flow through the real app and store: pick a word test, type it
 * with window key events, see the result card, retry with the same text.
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoryPreferences, selectLayoutMode } from "@myx/shell";
import App from "../App";
import { makeStore } from "../../store/store";
import { selectSessionResults } from "../../features/results/state/selectors";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") });
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const press = (key: string, gapMs = 120) =>
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key }));
    vi.advanceTimersByTime(gapMs);
  });

describe("typing flow", () => {
  it("types a 25-word test to the result card and retries it", () => {
    const store = makeStore(memoryPreferences());
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    // Settings: a 25-word test brings a 25-word passage.
    fireEvent.click(screen.getByRole("button", { name: "Words" }));
    fireEvent.click(screen.getByRole("button", { name: "25" }));
    const text = store.getState().session.session.body.text ?? "";
    expect(text.split(" ")).toHaveLength(25);

    press(text[0]);
    expect(store.getState().session.status).toBe("running");
    expect(selectLayoutMode(store.getState())).toBe("focused");

    // One typo, corrected, then the rest.
    press("#");
    press("Backspace");
    for (const character of text.slice(1)) press(character);

    const state = store.getState();
    expect(state.session.status).toBe("finished");
    expect(selectLayoutMode(state)).toBe("normal");
    const { status, results } = selectSessionResults(state);
    expect(status).toBe("ready");
    expect(results?.mode.completeOn).toBe("textEnd");
    expect(results?.totals.backspaces).toBe(1);
    expect(results?.accuracy.errors.total).toBe(1);
    expect(screen.getByRole("group", { name: "Next actions" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reset: same text again" }));
    expect(store.getState().session.status).toBe("idle");
    expect(store.getState().session.session.body.text).toBe(text);
  });

  it("types word by word: extras, an early space, ignored spaces", () => {
    const store = makeStore(memoryPreferences());
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Words" }));
    fireEvent.click(screen.getByRole("button", { name: "25" }));
    const text = store.getState().session.session.body.text ?? "";
    const [first, second, ...rest] = text.split(" ");

    // A space before any letter neither starts nor skips anything.
    press(" ");
    expect(store.getState().session.status).toBe("idle");

    // Two letters past the first word's end, then on.
    for (const character of first + "zz ") press(character);
    // One letter of the second word, then a space skips the rest of it;
    // the repeated space is ignored.
    press(second[0]);
    press(" ");
    press(" ");
    for (const character of rest.join(" ")) press(character);

    const { status, results } = selectSessionResults(store.getState());
    expect(status).toBe("ready");
    expect(results?.accuracy.errors.byType.extra).toBe(2);
    expect(results?.accuracy.errors.byType.miss ?? 0).toBe(second.length - 1);
    expect(results?.accuracy.errors.total).toBe(2 + second.length - 1);
    expect(store.getState().session.session.body.typed).toBe(
      [first + "zz", second[0], ...rest].join(" "),
    );
  });

  it("ends a timed test when its time is up", () => {
    const store = makeStore(memoryPreferences());
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Time/ }));
    fireEvent.click(screen.getByRole("button", { name: "15" }));
    const text = store.getState().session.session.body.text ?? "";

    for (const character of text.slice(0, 30)) press(character, 200);
    expect(store.getState().session.status).toBe("running");
    act(() => {
      vi.advanceTimersByTime(15_000);
    });

    const { status, results } = selectSessionResults(store.getState());
    expect(status).toBe("ready");
    expect(results?.progress.reason).toBe("timeEnd");
    expect(results?.progress.durationMs).toBeLessThanOrEqual(15_000);
  });
});
