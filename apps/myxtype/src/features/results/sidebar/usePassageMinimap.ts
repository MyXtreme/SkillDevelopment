import {
  useMemo,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useElementSize } from "@myx/hooks";
import {
  sliceForChar,
  type RhythmSegment,
  type TimelineIndex,
} from "@myx/typing-core";
import type { PassageWord } from "../passageModel";
import {
  useResultActions,
  useResultSnapshot,
  useResultSync,
} from "../state/hooks";
import { stepSlice } from "../timelineSteps";
import {
  buildMinimapModel,
  lastMapChar,
  minimapLens,
  scrollStepTarget,
  stripOpacity,
} from "./minimapModel";

/**
 * Gutter between the minimap's edge and its strips, so the viewport lens and
 * the hover outlines (which sit slightly outside the strips) are never
 * clipped by the container's `overflow: hidden`.
 */
export const GUTTER = 5;
/** How far the lens reaches past the strips it covers, vertically. */
const LENS_BLEED = 3;

interface MinimapOptions {
  words: readonly PassageWord[];
  timeline: TimelineIndex;
  rhythm: readonly RhythmSegment[];
}

const directionOf = (key: string) =>
  key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : null;

/**
 * The minimap's two roles. Graph mode: bound to the time cursor both ways.
 * Inspection mode: the passage's scrollbar (drag, click, arrow keys).
 */
export function usePassageMinimap({ words, timeline, rhythm }: MinimapOptions) {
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
  const lens = minimapLens(model, inspect, slice, viewport);

  const charFromEvent = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return model.charAt(
      event.clientX - box.left - GUTTER,
      event.clientY - box.top - GUTTER,
    );
  };
  const scrollTo = (charIndex: number) => {
    if (charIndex >= 0) actions.scrollToChar(charIndex);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlers = {
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const charIndex = charFromEvent(event);
      if (charIndex < 0) return;
      if (inspect) {
        if (dragging.current) scrollTo(charIndex);
        return;
      }
      const sliceIndex = sliceForChar(timeline, charIndex);
      if (sliceIndex >= 0) actions.setHover({ source: "minimap", sliceIndex });
    },
    onPointerLeave: () => actions.clearHover("minimap"),
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (!inspect || event.button !== 0) return;
      dragging.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      scrollTo(charFromEvent(event));
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      const direction = directionOf(event.key);
      if (model.rows.length === 0 || direction === null) return;
      const state = snapshot();
      if (inspect) {
        if (!state.viewport) return;
        event.preventDefault();
        scrollTo(scrollStepTarget(model, state.viewport, direction));
        return;
      }
      event.preventDefault();
      // Step through the slices, as the graph does with left/right.
      const last = timeline.slices.length - 1;
      const sliceIndex = stepSlice(state.hover?.sliceIndex, direction, last);
      actions.setHover({ source: "keyboard", sliceIndex });
    },
    onBlur: () => actions.clearHover("keyboard"),
  };

  return {
    ref,
    ready: size.width > 0,
    width: size.width,
    svgHeight: Math.max(size.height, model.contentHeight + GUTTER * 2),
    view,
    inspect,
    // Graph mode rests dimmed; a highlight or a time cursor lights it up.
    lit: highlight !== null || hover !== null,
    strips: model.strips.map((strip) => ({
      ...strip,
      shownOpacity: stripOpacity(strip, highlight, rhythm),
    })),
    lens: lens && {
      offset: GUTTER + lens.top - LENS_BLEED,
      height: lens.bottom - lens.top + LENS_BLEED * 2,
    },
    scrollPosition: viewport?.firstChar ?? 0,
    scrollMax: lastMapChar(model),
    handlers,
  };
}
