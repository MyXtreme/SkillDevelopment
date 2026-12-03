import type { MistakeType } from "../../context/TypingContext";
import type { RhythmType } from "../rhythm/rhythmAnalyzer";

export type ResultView = "graph" | "inspect";
export type DetailTab = "speed" | "accuracy" | "consistency";
export type HoverSource = "graph" | "minimap" | "keyboard";
export type SegmentHighlight =
  | { kind: "mistake"; type: MistakeType }
  | { kind: "rhythm"; type: RhythmType }
  | null;

export interface TimelineHover {
  source: HoverSource;
  sliceIndex: number;
}

export interface ResultSyncState {
  view: ResultView;
  activeTab: DetailTab | null;
  /** The one source of truth for the graph cursor and the minimap range. */
  hover: TimelineHover | null;
  /** A hovered stacked-bar segment: the minimap dims everything else. */
  highlight: SegmentHighlight;
  /** Minimap click → scroll the passage there. The nonce re-fires a target. */
  inspectTarget: { charIndex: number; nonce: number } | null;
  /** Minimap drag/keys in Inspection → scroll the passage to a character. */
  scrollRequest: { charIndex: number; nonce: number } | null;
  /** Inspection scroll window, as the range of characters on screen. */
  viewport: PassageViewport | null;
}

export interface PassageViewport {
  firstChar: number;
  lastChar: number; // inclusive
}

export interface ResultSyncActions {
  setView(view: ResultView): void;
  toggleView(): void;
  toggleTab(tab: DetailTab): void;
  closeTab(): void;
  setHover(hover: TimelineHover | null): void;
  clearHover(source: HoverSource): void;
  setHighlight(highlight: SegmentHighlight): void;
  inspectAt(charIndex: number): void;
  scrollToChar(charIndex: number): void;
  setViewport(viewport: PassageViewport | null): void;
}

export interface ResultSyncStore {
  getState(): ResultSyncState;
  subscribe(listener: () => void): () => void;
  actions: ResultSyncActions;
}

/** Switching views drops transient state, so nothing stale fires later. */
const VIEW_RESET = {
  hover: null,
  highlight: null,
  viewport: null,
  inspectTarget: null,
  scrollRequest: null,
} satisfies Partial<ResultSyncState>;

const sameHover = (a: TimelineHover | null, b: TimelineHover | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.source === b.source &&
    a.sliceIndex === b.sliceIndex);

const sameHighlight = (a: SegmentHighlight, b: SegmentHighlight) =>
  a === b || (a !== null && b !== null && a.kind === b.kind && a.type === b.type);

/**
 * Hover changes at pointer rate. A tiny external store lets only the parts
 * that read a value re-render, not the whole card.
 */
export function createResultSyncStore(
  initial: Partial<ResultSyncState> = {},
): ResultSyncStore {
  let state: ResultSyncState = {
    view: "graph",
    activeTab: null,
    hover: null,
    highlight: null,
    inspectTarget: null,
    scrollRequest: null,
    viewport: null,
    ...initial,
  };
  const listeners = new Set<() => void>();

  const set = (next: Partial<ResultSyncState>) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
  };

  const actions: ResultSyncActions = {
    setView: (view) => {
      if (state.view !== view) {
        set({ view, ...VIEW_RESET });
      }
    },
    toggleView: () =>
      set({
        view: state.view === "graph" ? "inspect" : "graph",
        ...VIEW_RESET,
      }),
    toggleTab: (tab) =>
      set({ activeTab: state.activeTab === tab ? null : tab }),
    closeTab: () => {
      if (state.activeTab !== null) set({ activeTab: null });
    },
    setHover: (hover) => {
      if (!sameHover(state.hover, hover)) set({ hover });
    },
    clearHover: (source) => {
      if (state.hover?.source === source) set({ hover: null });
    },
    setHighlight: (highlight) => {
      if (!sameHighlight(state.highlight, highlight)) set({ highlight });
    },
    inspectAt: (charIndex) =>
      set({
        view: "inspect",
        hover: null,
        highlight: null,
        inspectTarget: {
          charIndex,
          nonce: (state.inspectTarget?.nonce ?? 0) + 1,
        },
      }),
    scrollToChar: (charIndex) =>
      set({
        scrollRequest: {
          charIndex: Math.max(0, Math.round(charIndex)),
          nonce: (state.scrollRequest?.nonce ?? 0) + 1,
        },
      }),
    setViewport: (viewport) => {
      const current = state.viewport;
      if (
        current === viewport ||
        (current &&
          viewport &&
          current.firstChar === viewport.firstChar &&
          current.lastChar === viewport.lastChar)
      ) {
        return;
      }
      set({ viewport });
    },
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    actions,
  };
}
