import {
  combineReducers,
  configureStore,
  type ThunkAction,
  type UnknownAction,
} from "@reduxjs/toolkit";
import { myxStoreParts, type PreferenceStorage } from "@myx/shell";
import { resultViewSlice } from "../features/results/state/resultViewSlice";
import { sessionSlice } from "../features/session/state/sessionSlice";
import {
  sanitizeTypingPrefs,
  typingPrefsSlice,
} from "../features/session/preferences/typingPrefsSlice";
import { listeners } from "./listeners";

/** Builds the MyXtype store; tests pass in-memory storage. */
export function makeStore(storage?: PreferenceStorage) {
  const parts = myxStoreParts({
    storage,
    persisted: [
      {
        key: "myxtype.typingPrefs",
        reducerKey: typingPrefsSlice.name,
        sanitize: sanitizeTypingPrefs,
      },
    ],
    // The finished session's event log is large; dev checks skip it.
    uncheckedPaths: ["session.session"],
  });

  const rootReducer = combineReducers({
    ...parts.reducers,
    [sessionSlice.name]: sessionSlice.reducer,
    [typingPrefsSlice.name]: typingPrefsSlice.reducer,
    [resultViewSlice.name]: resultViewSlice.reducer,
  });

  return configureStore({
    reducer: rootReducer,
    preloadedState: parts.preloadedState as Partial<
      ReturnType<typeof rootReducer>
    >,
    middleware: (getDefault) =>
      getDefault({
        ...parts.checks,
        serializableCheck: {
          ...parts.checks.serializableCheck,
          ignoredActions: ["session/sessionFinished"],
        },
      })
        .prepend(listeners.middleware)
        .concat(parts.persistMiddleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
export type AppThunk<R = void> = ThunkAction<R, RootState, unknown, UnknownAction>;
