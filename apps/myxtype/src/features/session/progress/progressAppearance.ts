export type VariantType = "number" | "bar";
export type DirectionType = "grow" | "shrink";

export interface ProgressAppearance {
  variant: VariantType;
  direction: DirectionType;
}

export const DEFAULT_PROGRESS_APPEARANCE: ProgressAppearance = {
  variant: "number",
  direction: "shrink",
};
