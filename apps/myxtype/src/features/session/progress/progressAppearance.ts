/** number: the seconds or words left. bar: a line that fills or drains. */
export const PROGRESS_VARIANTS = ["number", "bar"] as const;
export type VariantType = (typeof PROGRESS_VARIANTS)[number];
/** For the bar: grow fills it as the test runs, shrink drains it. */
export const PROGRESS_DIRECTIONS = ["grow", "shrink"] as const;
export type DirectionType = (typeof PROGRESS_DIRECTIONS)[number];

export interface ProgressAppearance {
  variant: VariantType;
  direction: DirectionType;
}

export const DEFAULT_PROGRESS_APPEARANCE: ProgressAppearance = {
  variant: "number",
  direction: "shrink",
};
