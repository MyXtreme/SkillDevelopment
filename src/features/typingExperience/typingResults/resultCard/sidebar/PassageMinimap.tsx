import {
  useMemo,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useElementSize } from "../../../../../hooks/resizeManager/useElementSize";
import type { RhythmSegment } from "../../rhythm/rhythmAnalyzer";
import {
  sliceForChar,
  type TimelineIndex,
} from "../../timeline/timelineIndex";
import { PASSAGE_ID, type PassageWord } from "../passageModel";
import {
  useResultActions,
  useResultSnapshot,
  useResultSync,
} from "../ResultSyncContext";
import { buildMinimapModel, stripMatches } from "./minimapModel";
import styles from "./passage-minimap.module.css";

interface PassageMinimapProps {
  words: readonly PassageWord[];
  timeline: TimelineIndex;
  rhythm: readonly RhythmSegment[];
}

/**
 * An abstract, editor-style map of the passage: one strip per word, colored
 * where mistakes landed. In Graph mode it is bound to the graph's time
 * cursor both ways; in Inspection mode it is the passage's scrollbar.
 */
export function PassageMinimap({ words, timeline, rhythm }: PassageMinimapProps) {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const view = useResultSync((state) => state.view);
  const hover = useResultSync((state) => state.hover);
  const highlight = useResultSync((state) => state.highlight);
  const viewport = useResultSync((state) => state.viewport);
  const actions = useResultActions();
  const snapshot = useResultSnapshot();
  const dragging = useRef(false);

  const model = useMemo(
    () => buildMinimapModel(words, size),
    [words, size],
  );

  const inspect = view === "inspect";
  const slice = hover ? timeline.slices[hover.sliceIndex] : undefined;
  const hoverRects =
    !inspect && slice
      ? model.rangeRects(slice.charStart, Math.max(slice.charEnd, slice.charStart + 1))
      : [];
  const viewportRects = inspect && viewport
    ? model.rangeRects(viewport.firstChar, viewport.lastChar + 1)
    : [];
  const viewportTop = viewportRects[0]?.y ?? 0;
  const viewportBottom =
    (viewportRects[viewportRects.length - 1]?.y ?? 0) + model.pitch;

  const charFromEvent = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return model.charAt(event.clientX - box.left, event.clientY - box.top);
  };

  const scrollTo = (charIndex: number) => {
    if (charIndex >= 0) actions.scrollToChar(charIndex);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const charIndex = charFromEvent(event);
    if (charIndex < 0) return;
    if (inspect) {
      if (dragging.current) scrollTo(charIndex);
      return;
    }
    const sliceIndex = sliceForChar(timeline, charIndex);
    if (sliceIndex >= 0) actions.setHover({ source: "minimap", sliceIndex });
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!inspect || event.button !== 0) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    scrollTo(charFromEvent(event));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (inspect) return;
    const charIndex = charFromEvent(event);
    if (charIndex >= 0) actions.inspectAt(charIndex);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { rows } = model;
    if (rows.length === 0) return;
    const state = snapshot();
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;

    if (inspect) {
      if (!step || !state.viewport) return;
      event.preventDefault();
      const target = step > 0 ? state.viewport.lastChar + 1 : state.viewport.firstChar - 1;
      scrollTo(Math.max(0, Math.min(target, rows[rows.length - 1].charEnd - 1)));
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      const current = state.hover ? timeline.slices[state.hover.sliceIndex] : undefined;
      event.preventDefault();
      actions.inspectAt(current?.charStart ?? 0);
      return;
    }
    if (!step) return;
    event.preventDefault();
    // Step through the slices, as the graph does with left/right.
    const last = timeline.slices.length - 1;
    const now = state.hover?.sliceIndex;
    const next =
      now === undefined ? (step > 0 ? 0 : last) : Math.max(0, Math.min(last, now + step));
    actions.setHover({ source: "keyboard", sliceIndex: next });
  };

  return (
    <div
      ref={ref}
      className={styles.minimap}
      data-mode={view}
      tabIndex={0}
      role={inspect ? "scrollbar" : "group"}
      aria-label={
        inspect
          ? "Passage minimap. Up and down arrows scroll the passage."
          : "Passage minimap. Up and down arrows step through time, Enter inspects."
      }
      aria-controls={inspect ? PASSAGE_ID : undefined}
      aria-orientation={inspect ? "vertical" : undefined}
      aria-valuenow={inspect ? (viewport?.firstChar ?? 0) : undefined}
      aria-valuemin={inspect ? 0 : undefined}
      aria-valuemax={inspect ? (model.rows[model.rows.length - 1]?.charEnd ?? 0) : undefined}
      onPointerMove={onPointerMove}
      onPointerLeave={() => actions.clearHover("minimap")}
      onPointerDown={onPointerDown}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onBlur={() => actions.clearHover("keyboard")}
    >
      {size.width > 0 && (
        <svg
          className={styles.svg}
          width={size.width}
          height={Math.max(size.height, model.contentHeight)}
          aria-hidden="true"
        >
          {model.strips.map((strip) => (
            <rect
              key={strip.key}
              x={strip.x}
              y={strip.y}
              width={strip.width}
              height={strip.height}
              rx={Math.min(1, strip.height / 2)}
              style={{ fill: strip.colorVar }}
              opacity={
                stripMatches(strip, highlight, rhythm)
                  ? strip.opacity
                  : strip.opacity * 0.18
              }
              className={styles.strip}
            />
          ))}

          {hoverRects.map((rect) => (
            <rect
              key={`h${rect.y}`}
              className={styles.range}
              x={rect.x - 1}
              y={rect.y - 1.5}
              width={rect.width + 1}
              height={model.barHeight + 3}
              rx={1.5}
            />
          ))}

          {inspect && viewportRects.length > 0 && (
            <rect
              className={styles.viewport}
              x={0.5}
              y={Math.max(0.5, viewportTop - 2.5)}
              width={size.width - 1}
              height={
                viewportBottom - viewportTop + 3 -
                Math.max(0, 0.5 - (viewportTop - 2.5))
              }
              rx={3}
            />
          )}
        </svg>
      )}
    </div>
  );
}
