import { useMemo } from "react";
import { bindActionCreators } from "@reduxjs/toolkit";
import { useAppDispatch, useAppSelector, useAppStore } from "../../../store/hooks";
import {
  highlightChanged,
  hoverChanged,
  hoverCleared,
  inspectedAt,
  scrolledToChar,
  viewChanged,
  viewportChanged,
  viewToggled,
  type ResultViewState,
} from "./resultViewSlice";

/** Re-renders only when the selected part of the result view changes. */
export function useResultSync<T>(selector: (state: ResultViewState) => T): T {
  return useAppSelector((state) => selector(state.resultView));
}

/** The result view's actions, bound to the store. */
export function useResultActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () =>
      bindActionCreators(
        {
          setView: viewChanged,
          toggleView: viewToggled,
          setHover: hoverChanged,
          clearHover: hoverCleared,
          setHighlight: highlightChanged,
          inspectAt: inspectedAt,
          scrollToChar: scrolledToChar,
          setViewport: viewportChanged,
        },
        dispatch,
      ),
    [dispatch],
  );
}

/** Imperative read, for event handlers that must not subscribe. */
export function useResultSnapshot(): () => ResultViewState {
  const store = useAppStore();
  return () => store.getState().resultView;
}
