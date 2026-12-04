import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import { layoutModeChanged } from "@myx/shell";
import {
  sessionFinished,
  sessionReset,
  sessionStarted,
} from "../features/session/state/sessionSlice";
import {
  difficultyChanged,
  durationChosen,
  wordRangeChosen,
} from "../features/session/preferences/typingPrefsSlice";
import {
  regenerateText,
  textConfigChanged,
} from "../features/session/state/textThunks";
import { resultViewReset } from "../features/results/state/resultViewSlice";
import type { AppDispatch, RootState } from "./store";

/**
 * The cross-slice flow, in one place: slices stay unaware of each other.
 * - typing starts → the chrome fades (focused layout)
 * - the run ends or resets → chrome back, the result view starts fresh
 * - settings change before typing → a passage that fits them
 */
export const listeners = createListenerMiddleware();
const startListening = listeners.startListening.withTypes<
  RootState,
  AppDispatch
>();

startListening({
  actionCreator: sessionStarted,
  effect: (_action, api) => {
    api.dispatch(layoutModeChanged("focused"));
  },
});

startListening({
  matcher: isAnyOf(sessionFinished, sessionReset),
  effect: (_action, api) => {
    api.dispatch(layoutModeChanged("normal"));
    api.dispatch(resultViewReset());
  },
});

startListening({
  matcher: isAnyOf(durationChosen, wordRangeChosen, difficultyChanged),
  effect: (_action, api) => {
    const current = api.getState();
    const previous = api.getOriginalState();
    if (current.session.status !== "idle") return;
    if (!textConfigChanged(previous.typingPrefs.config, current.typingPrefs.config)) {
      return;
    }
    api.dispatch(regenerateText());
  },
});
