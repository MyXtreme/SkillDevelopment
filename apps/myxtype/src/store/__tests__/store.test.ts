import { describe, expect, it } from "vitest";
import { memoryPreferences, selectLayoutMode } from "@myx/shell";
import { DEFAULT_TYPING_SESSION } from "@myx/typing-core";
import { makeStore } from "../store";
import {
  sessionFinished,
  sessionReset,
  sessionStarted,
  textChanged,
} from "../../features/session/state/sessionSlice";
import {
  durationChosen,
  wordRangeChosen,
} from "../../features/session/preferences/typingPrefsSlice";
import {
  hoverChanged,
  hoverCleared,
  inspectedAt,
  viewChanged,
} from "../../features/results/state/resultViewSlice";

const setup = (saved: Record<string, unknown> = {}) => {
  const storage = memoryPreferences(saved);
  return { store: makeStore(storage), storage };
};

describe("resultView slice", () => {
  it("keeps the same state when the hover does not change", () => {
    const { store } = setup();
    store.dispatch(hoverChanged({ source: "graph", sliceIndex: 2 }));
    const before = store.getState().resultView;
    store.dispatch(hoverChanged({ source: "graph", sliceIndex: 2 }));
    store.dispatch(hoverCleared("minimap"));
    expect(store.getState().resultView).toBe(before);
  });

  it("drops transient state when the view switches", () => {
    const { store } = setup();
    store.dispatch(hoverChanged({ source: "graph", sliceIndex: 1 }));
    store.dispatch(viewChanged("inspect"));
    expect(store.getState().resultView.hover).toBeNull();
    expect(store.getState().resultView.view).toBe("inspect");
  });

  it("bumps the nonce so the same target fires again", () => {
    const { store } = setup();
    store.dispatch(inspectedAt(4));
    store.dispatch(inspectedAt(4));
    expect(store.getState().resultView.inspectTarget).toEqual({
      charIndex: 4,
      nonce: 2,
    });
  });
});

describe("session flow", () => {
  it("focuses the layout while typing and resets after", () => {
    const { store } = setup();
    store.dispatch(sessionStarted());
    expect(selectLayoutMode(store.getState())).toBe("focused");

    store.dispatch(inspectedAt(3));
    store.dispatch(sessionFinished(DEFAULT_TYPING_SESSION));
    expect(selectLayoutMode(store.getState())).toBe("normal");
    expect(store.getState().resultView.inspectTarget).toBeNull();
    expect(store.getState().session.status).toBe("finished");
  });

  it("retry keeps the text, next drops it", () => {
    const { store } = setup();
    store.dispatch(textChanged("same words"));
    const configuration = store.getState().typingPrefs.config;
    store.dispatch(sessionReset({ keepText: true, configuration }));
    expect(store.getState().session.session.body.text).toBe("same words");
    store.dispatch(sessionReset({ keepText: false, configuration }));
    expect(store.getState().session.session.body.text).toBeNull();
  });

  it("a new word count before typing brings a passage of that length", () => {
    const { store } = setup();
    store.dispatch(textChanged("old"));
    store.dispatch(wordRangeChosen(25));
    const text = store.getState().session.session.body.text ?? "";
    expect(text.split(" ")).toHaveLength(25);
  });

  it("changing only the duration keeps the passage", () => {
    const { store } = setup();
    store.dispatch(textChanged("keep me"));
    store.dispatch(durationChosen(60));
    expect(store.getState().session.session.body.text).toBe("keep me");
  });
});

describe("persisted preferences", () => {
  it("saves typing preferences when they change and restores them", () => {
    const { store, storage } = setup();
    store.dispatch(durationChosen(60));
    expect(storage.data["myxtype.typingPrefs"]).toMatchObject({
      config: { duration: 60, completeOn: "timeEnd" },
    });

    const restored = makeStore(storage);
    expect(restored.getState().typingPrefs.config.duration).toBe(60);
  });

  it("ignores corrupt saved values", () => {
    const { store } = setup({
      "myxtype.typingPrefs": { config: { duration: "soon", completeOn: 7 } },
      "shell.preferences": { theme: "neon" },
    });
    expect(store.getState().typingPrefs.config.duration).toBe(30);
    expect(store.getState().typingPrefs.config.completeOn).toBe("timeEnd");
    expect(store.getState().shell.preferences.theme).toBe("iron-gall-old");
  });
});
