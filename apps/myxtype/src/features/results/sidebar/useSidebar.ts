import { useCallback, useMemo } from "react";
import type { MistakeType, RhythmType, TypingAnalysis } from "@myx/typing-core";
import { useResultActions, useResultSync } from "../state/hooks";
import { mistakeSegments, rhythmSegments } from "./sidebarSegments";

/**
 * The breakdown bar follows the canvas: rhythm beside the graph, mistake
 * types beside the passage. Selecting a segment highlights it everywhere.
 */
export function useSidebar(results: TypingAnalysis) {
  const view = useResultSync((state) => state.view);
  const { setHighlight } = useResultActions();
  const inspect = view === "inspect";

  const mistakes = useMemo(() => mistakeSegments(results), [results]);
  const rhythm = useMemo(() => rhythmSegments(results), [results]);

  const onSelect = useCallback(
    (key: string | null) =>
      setHighlight(
        key === null
          ? null
          : inspect
            ? { kind: "mistake", type: key as MistakeType }
            : { kind: "rhythm", type: key as RhythmType },
      ),
    [inspect, setHighlight],
  );

  return {
    mode: view,
    title: inspect ? "Mistake types" : "Rhythm",
    segments: inspect ? mistakes : rhythm,
    emptyLabel: inspect ? "no mistakes" : "no rhythm data",
    onSelect,
  };
}
