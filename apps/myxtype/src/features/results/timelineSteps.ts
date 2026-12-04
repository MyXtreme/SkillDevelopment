import { clamp } from "@myx/utils";

/**
 * Keyboard stepping through the time slices, shared by the graph and the
 * minimap: from nothing, the first (forward) or last (back) slice; otherwise
 * one step, kept inside the test.
 */
export function stepSlice(
  current: number | undefined,
  direction: 1 | -1,
  last: number,
): number {
  if (current === undefined) return direction > 0 ? 0 : last;
  return clamp(current + direction, 0, last);
}
