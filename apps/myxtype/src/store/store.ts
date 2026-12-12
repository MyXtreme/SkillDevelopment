import type { ThunkAction, UnknownAction } from "@reduxjs/toolkit";
import { createMyxStore, type PreferenceStorage } from "@myx/shell";
import { resultViewSlice } from "../features/results/state/resultViewSlice";
import { sessionSlice } from "../features/session/state/sessionSlice";
import {
  sanitizeTypingPrefs,
  typingPrefsSlice,
} from "../features/session/preferences/typingPrefsSlice";
import { listeners } from "./listeners";

/**
 * Builds the MyXtype store: the shell's part comes from createMyxStore, so
 * only MyXtype's slices are listed here. Tests pass in-memory storage.
 */
export function makeStore(storage?: PreferenceStorage) {
  return createMyxStore({
    storage,
    reducers: {
      [sessionSlice.name]: sessionSlice.reducer,
      [typingPrefsSlice.name]: typingPrefsSlice.reducer,
      [resultViewSlice.name]: resultViewSlice.reducer,
    },
    persisted: [
      {
        key: "myxtype.typingPrefs",
        reducerKey: typingPrefsSlice.name,
        sanitize: sanitizeTypingPrefs,
      },
    ],
    // The finished session's event log is large; dev checks skip it.
    uncheckedPaths: ["session.session"],
    ignoredActions: ["session/sessionFinished"],
    prepend: [listeners.middleware],
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
export type AppThunk<R = void> = ThunkAction<R, RootState, unknown, UnknownAction>;
