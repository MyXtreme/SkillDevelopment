import type { ProgressAppearance } from "./typingControls/ProgressDisplay";

export const MEASURE_CONFIG_OPTIONS = {
  DURATION_OPTIONS: [15, 30, 60],
  WORD_RANGE_OPTIONS: [25, 50, 100],
};

export const DEFAULT_PROGRESS_APPEARANCE: ProgressAppearance = {
  variant: "number",
  direction: "shrink",
};
