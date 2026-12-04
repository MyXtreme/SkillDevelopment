import type { KeyboardEvent, PointerEvent } from "react";
import type { SpeedMetricId, TypingAnalysis } from "@myx/typing-core";
import { useAppDispatch } from "../../../../store/hooks";
import { speedLinesChanged } from "../../../session/preferences/typingPrefsSlice";
import { useResultActions, useResultSnapshot } from "../../state/hooks";
import {
  appendSlot,
  graphKeyStep,
  MAX_LINES,
  removeSlot,
  replaceSlot,
  toActive,
} from "./graphControls";
import { useSpeedGraph } from "./useSpeedGraph";

/** Pointer slack around the plot before the cursor lets go. */
const EDGE_SLACK_PX = 8;

/**
 * The result card's speed graph: the model, the legend slots (each one a
 * metric picker that updates the saved preference), and the synced hover
 * from pointer and keyboard.
 */
export function useResultGraph(results: TypingAnalysis) {
  const { series, visible } = results.speed;
  const { slices } = results.timeline;
  const graph = useSpeedGraph(series, visible, slices);
  const { model } = graph;
  const dispatch = useAppDispatch();
  const { setHover, clearHover } = useResultActions();
  const snapshot = useResultSnapshot();

  // The selection is a result preference: it outlives this test.
  const setVisible = (ids: SpeedMetricId[]) => {
    if (ids.length > 0) dispatch(speedLinesChanged(toActive(ids)));
  };

  const slots = model.lines.map((line, slot) => ({
    line,
    accent: slot === 0,
    value: line.id,
    taken: visible.filter((id) => id !== line.id),
    canRemove: visible.length > 1,
    onSelect: (id: SpeedMetricId) => setVisible(replaceSlot(visible, slot, id)),
    onRemove: () => setVisible(removeSlot(visible, slot)),
  }));
  const addSlot =
    visible.length < MAX_LINES
      ? {
          taken: visible,
          onSelect: (id: SpeedMetricId) => setVisible(appendSlot(visible, id)),
        }
      : null;

  const plotProps = {
    tabIndex: 0,
    role: "application",
    "aria-label":
      "Speed over time. Use left and right arrows to step through the test.",
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const box = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - box.left;
      if (
        x < model.plot.left - EDGE_SLACK_PX ||
        x > model.plot.right + EDGE_SLACK_PX
      ) {
        clearHover("graph");
        return;
      }
      const index = model.indexAtPx(x);
      if (index >= 0) setHover({ source: "graph", sliceIndex: index });
    },
    onPointerLeave: () => clearHover("graph"),
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      const last = slices.length - 1;
      if (last < 0) return;
      const next = graphKeyStep(event.key, snapshot().hover?.sliceIndex, last);
      if (next === null) return;
      if (next === "clear") {
        clearHover("keyboard");
        return;
      }
      event.preventDefault();
      setHover({ source: "keyboard", sliceIndex: next });
    },
    onBlur: () => clearHover("keyboard"),
  };

  return { ...graph, series, slices, slots, addSlot, plotProps };
}
