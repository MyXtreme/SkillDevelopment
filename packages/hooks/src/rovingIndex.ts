/** Keys that move along a row of items, and where they lead. */
export type RovingKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "Home" | "End";

export interface RovingOptions {
  orientation?: "horizontal" | "vertical" | "both";
  /** Wrap from the last item to the first and back. */
  wrap?: boolean;
}

/**
 * The index a key moves to from `current` among `count` items, or null when
 * the key does not move. Pure, so lists and tabs share one rule.
 */
export function rovingIndex(
  key: string,
  current: number,
  count: number,
  { orientation = "horizontal", wrap = true }: RovingOptions = {},
): number | null {
  if (count <= 0) return null;
  const previous =
    (orientation !== "vertical" && key === "ArrowLeft") ||
    (orientation !== "horizontal" && key === "ArrowUp");
  const next =
    (orientation !== "vertical" && key === "ArrowRight") ||
    (orientation !== "horizontal" && key === "ArrowDown");

  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (previous) {
    if (current > 0) return current - 1;
    return wrap ? count - 1 : 0;
  }
  if (next) {
    if (current < count - 1) return current + 1;
    return wrap ? 0 : count - 1;
  }
  return null;
}
