/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  createResultSyncStore,
  type ResultSyncActions,
  type ResultSyncState,
  type ResultSyncStore,
} from "./resultSyncStore";

const ResultSyncContext = createContext<ResultSyncStore | null>(null);

export function ResultSyncProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createResultSyncStore());
  return <ResultSyncContext value={store}>{children}</ResultSyncContext>;
}

function useStore(): ResultSyncStore {
  const store = useContext(ResultSyncContext);
  if (!store) {
    throw new Error("Result card parts must be used within ResultSyncProvider");
  }
  return store;
}

/** Re-renders only when the selected value changes (by Object.is). */
export function useResultSync<T>(selector: (state: ResultSyncState) => T): T {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, () =>
    selector(store.getState()),
  );
}

export function useResultActions(): ResultSyncActions {
  return useStore().actions;
}

/** Imperative read, for event handlers that must not subscribe. */
export function useResultSnapshot(): () => ResultSyncState {
  return useStore().getState;
}
