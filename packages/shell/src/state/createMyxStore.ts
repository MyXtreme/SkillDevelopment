import {
  combineReducers,
  configureStore,
  type EnhancedStore,
  type Middleware,
  type ReducersMapObject,
  type StateFromReducersMapObject,
  type ThunkDispatch,
  type UnknownAction,
} from "@reduxjs/toolkit";
import { myxStoreParts, type MyxStoreOptions } from "./myxStore";
import type { ShellRootState } from "./shellReducer";

export interface CreateMyxStoreOptions<R extends ReducersMapObject>
  extends MyxStoreOptions {
  /** The app's own slices, mounted next to `shell`. */
  reducers: R;
  /** Middleware that runs before the defaults (the app's listeners). */
  prepend?: readonly Middleware[];
  /** Actions whose payloads the dev-only serializable check skips. */
  ignoredActions?: readonly string[];
}

/** The state of a MyX store: the shell plus the app's slices. */
export type MyxStoreState<R extends ReducersMapObject> = ShellRootState &
  StateFromReducersMapObject<R>;

/** A MyX store: plain actions and thunks (the default middleware). */
export type MyxStore<R extends ReducersMapObject> = EnhancedStore<
  MyxStoreState<R>,
  UnknownAction
> & {
  dispatch: ThunkDispatch<MyxStoreState<R>, unknown, UnknownAction>;
};

/**
 * Builds a MyX app's store: the shell state (layout, preferences, settings)
 * restored from storage and saved when it changes, plus the app's slices.
 * Every app builds its store here, so the shell part is never copied.
 */
export function createMyxStore<R extends ReducersMapObject>({
  reducers,
  prepend = [],
  ignoredActions = [],
  ...options
}: CreateMyxStoreOptions<R>): MyxStore<R> {
  const parts = myxStoreParts(options);
  // Built from a plain reducer map: the generic app map is typed once, in
  // the return type, instead of through configureStore's inference.
  const reducerMap: ReducersMapObject = { ...reducers, ...parts.reducers };
  const store = configureStore({
    reducer: combineReducers(reducerMap),
    // Shape-checked by each persisted slice's sanitize, not by the compiler.
    preloadedState: parts.preloadedState,
    middleware: (getDefault) =>
      getDefault({
        immutableCheck: parts.checks.immutableCheck,
        serializableCheck: {
          ...parts.checks.serializableCheck,
          ignoredActions: [...ignoredActions],
        },
      })
        .prepend(...prepend)
        // Typed for ShellRootState, which the map above always mounts.
        .concat(parts.persistMiddleware as Middleware),
  });
  return store as unknown as MyxStore<R>;
}
