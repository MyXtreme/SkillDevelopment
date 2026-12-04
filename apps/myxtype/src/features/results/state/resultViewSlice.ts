import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { MistakeType, RhythmType } from "@myx/typing-core";

export type ResultView = "graph" | "inspect";
export type HoverSource = "graph" | "minimap" | "keyboard";
export type SegmentHighlight =
  | { kind: "mistake"; type: MistakeType }
  | { kind: "rhythm"; type: RhythmType }
  | null;

export interface TimelineHover {
  source: HoverSource;
  sliceIndex: number;
}

export interface PassageViewport {
  firstChar: number;
  lastChar: number; // inclusive
}

/** A one-shot request; the nonce makes the same target fire again. */
export interface CharRequest {
  charIndex: number;
  nonce: number;
}

export interface ResultViewState {
  view: ResultView;
  /** The one source of truth for the graph cursor and the minimap range. */
  hover: TimelineHover | null;
  /** A selected stacked-bar segment: the minimap dims everything else. */
  highlight: SegmentHighlight;
  /** Minimap click → scroll the passage there. */
  inspectTarget: CharRequest | null;
  /** Minimap drag/keys in Inspection → scroll the passage to a character. */
  scrollRequest: CharRequest | null;
  /** Inspection scroll window, as the range of characters on screen. */
  viewport: PassageViewport | null;
}

const initialState: ResultViewState = {
  view: "graph",
  hover: null,
  highlight: null,
  inspectTarget: null,
  scrollRequest: null,
  viewport: null,
};

const sameHover = (a: TimelineHover | null, b: TimelineHover | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.source === b.source &&
    a.sliceIndex === b.sliceIndex);

const sameHighlight = (a: SegmentHighlight, b: SegmentHighlight) =>
  a === b || (a !== null && b !== null && a.kind === b.kind && a.type === b.type);

const sameViewport = (a: PassageViewport | null, b: PassageViewport | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.firstChar === b.firstChar &&
    a.lastChar === b.lastChar);

/** Switching views drops transient state, so nothing stale fires later. */
const dropTransient = (state: ResultViewState) => {
  state.hover = null;
  state.highlight = null;
  state.viewport = null;
  state.inspectTarget = null;
  state.scrollRequest = null;
};

/**
 * How the result card is being looked at: which view, what is hovered or
 * highlighted, where the passage is scrolled. Hover changes at pointer rate;
 * unchanged values return early so the state reference stays the same.
 */
export const resultViewSlice = createSlice({
  name: "resultView",
  initialState,
  reducers: {
    resultViewReset: () => initialState,
    viewChanged(state, action: PayloadAction<ResultView>) {
      if (state.view === action.payload) return;
      state.view = action.payload;
      dropTransient(state);
    },
    viewToggled(state) {
      state.view = state.view === "graph" ? "inspect" : "graph";
      dropTransient(state);
    },
    hoverChanged(state, action: PayloadAction<TimelineHover | null>) {
      if (sameHover(state.hover, action.payload)) return;
      state.hover = action.payload;
    },
    hoverCleared(state, action: PayloadAction<HoverSource>) {
      if (state.hover?.source === action.payload) state.hover = null;
    },
    highlightChanged(state, action: PayloadAction<SegmentHighlight>) {
      if (sameHighlight(state.highlight, action.payload)) return;
      state.highlight = action.payload;
    },
    inspectedAt(state, action: PayloadAction<number>) {
      state.view = "inspect";
      state.hover = null;
      state.highlight = null;
      state.inspectTarget = {
        charIndex: action.payload,
        nonce: (state.inspectTarget?.nonce ?? 0) + 1,
      };
    },
    scrolledToChar(state, action: PayloadAction<number>) {
      state.scrollRequest = {
        charIndex: Math.max(0, Math.round(action.payload)),
        nonce: (state.scrollRequest?.nonce ?? 0) + 1,
      };
    },
    viewportChanged(state, action: PayloadAction<PassageViewport | null>) {
      if (sameViewport(state.viewport, action.payload)) return;
      state.viewport = action.payload;
    },
  },
});

export const {
  resultViewReset,
  viewChanged,
  viewToggled,
  hoverChanged,
  hoverCleared,
  highlightChanged,
  inspectedAt,
  scrolledToChar,
  viewportChanged,
} = resultViewSlice.actions;
