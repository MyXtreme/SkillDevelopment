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

/**
 * Gutter between the minimap's edge and its strips, so the viewport lens and
 * the hover outlines (which sit slightly outside the strips) are never
 * clipped by the container's `overflow: hidden`.
 */
const GUTTER = 5;
/** How far the lens reaches past the strips it covers, vertically. */
const LENS_BLEED = 3;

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
    () =>
      buildMinimapModel(words, {
        width: Math.max(0, size.width - GUTTER * 2),
        height: Math.max(0, size.height - GUTTER * 2),
      }),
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
  // The lens frames the visible rows in Inspection mode, the hovered slice in Graph mode.
  const lensRects = inspect ? viewportRects : hoverRects;
  const lensTop = lensRects[0]?.y ?? 0;
  const lensBottom = (lensRects[lensRects.length - 1]?.y ?? 0) + model.barHeight;

  const charFromEvent = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return model.charAt(
      event.clientX - box.left - GUTTER,
      event.clientY - box.top - GUTTER,
    );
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
      // Graph mode rests dimmed; a highlight or a time cursor lights it up.
      data-lit={highlight !== null || hover !== null}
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
          height={Math.max(size.height, model.contentHeight + GUTTER * 2)}
          aria-hidden="true"
        >
          <g transform={`translate(${GUTTER} ${GUTTER})`}>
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
          </g>
        </svg>
      )}

      {size.width > 0 && lensRects.length > 0 && (
        <div
          className={styles.lens}
          aria-hidden="true"
          style={{
            transform: `translateY(${GUTTER + lensTop - LENS_BLEED}px)`,
            height: lensBottom - lensTop + LENS_BLEED * 2,
          }}
        />
      )}
    </div>
  );
}
