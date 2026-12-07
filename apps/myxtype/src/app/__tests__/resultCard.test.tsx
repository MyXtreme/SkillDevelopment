// @vitest-environment jsdom
/**
 * The result card's interactions after the presentational refactor, through
 * the real app: hero tabs, passage view, legend picker (a saved
 * preference), metrics dialog and the breakdown bar.
 */
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoryPreferences } from "@myx/shell";
import App from "../App";
import { makeStore } from "../../store/store";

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
  Element.prototype.scrollIntoView ??= () => {};
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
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

/** Finishes a 25-word test with two typos left in. */
function finishWordTest() {
  const storage = memoryPreferences();
  const store = makeStore(storage);
  render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Words" }));
  fireEvent.click(screen.getByRole("button", { name: "25" }));
  const text = store.getState().session.session.body.text ?? "";
  // Word-based input: a wrong key where a space is expected would not advance
  // the word, so typos go only on letters (first letter at/after 3 and 9).
  const chars = [...text];
  const typoAt = new Set(
    [3, 9].map((from) => {
      let at = from;
      while (chars[at] === " ") at += 1;
      return at;
    }),
  );
  chars.forEach((character, i) => press(typoAt.has(i) ? "#" : character));
  expect(store.getState().session.status).toBe("finished");
  return { store, storage };
}

describe("result card", () => {
  it("switches between the graph and the passage with the hero tabs", () => {
    const { store } = finishWordTest();
    const tabs = screen.getByRole("tablist", { name: "Result" });
    const [speed, accuracy] = within(tabs).getAllByRole("tab");
    expect(speed.getAttribute("aria-selected")).toBe("true");

    fireEvent.click(accuracy);
    expect(store.getState().resultView.view).toBe("inspect");
    const passage = screen.getByRole("region", { name: /Typed passage/ });
    // Both typos are marked and reachable by keyboard.
    expect(passage.querySelectorAll("[data-mark]")).toHaveLength(2);

    // Arrow keys move between the tabs (roving focus).
    fireEvent.keyDown(tabs, { key: "ArrowUp" });
    expect(store.getState().resultView.view).toBe("graph");
  });

  it("changes a plotted line from the legend and keeps it as a preference", () => {
    const { store, storage } = finishWordTest();
    fireEvent.click(screen.getByRole("button", { name: /^Line: WPM/ }));
    const list = screen.getByRole("listbox");
    fireEvent.click(within(list).getByRole("option", { name: "Strict WPM" }));

    expect(store.getState().typingPrefs.results.speed.visible).toEqual([
      "strictWpm",
      "rawWpm",
    ]);
    expect(storage.data["myxtype.typingPrefs"]).toMatchObject({
      results: { speed: { visible: ["strictWpm", "rawWpm"] } },
    });
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("opens all metrics in a dialog and closes it", () => {
    finishWordTest();
    fireEvent.click(screen.getByRole("button", { name: "All metrics" }));
    const dialog = screen.getByRole("dialog", { name: "All metrics" });
    expect(dialog.hasAttribute("open")).toBe(true);
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(dialog.hasAttribute("open")).toBe(false);
  });

  it("selects a mistake type in the breakdown bar", () => {
    const { store } = finishWordTest();
    fireEvent.click(screen.getAllByRole("tab")[1]);
    const bar = screen.getByRole("group", { name: "Mistake types segments" });
    const [segment] = within(bar).getAllByRole("button");
    fireEvent.click(segment);
    expect(store.getState().resultView.highlight).toMatchObject({
      kind: "mistake",
    });
    fireEvent.keyDown(segment, { key: "Escape" });
    expect(store.getState().resultView.highlight).toBeNull();
  });
});
