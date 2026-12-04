import type { ActiveSpeedMetrics, SpeedMetricId } from "@myx/typing-core";
import { stepSlice } from "../../timelineSteps";

export const MAX_LINES = 3;

/** The plotted lines as stored: one to three ids. */
export const toActive = (ids: readonly SpeedMetricId[]) =>
  ids.slice(0, MAX_LINES) as unknown as ActiveSpeedMetrics;

export const replaceSlot = (
  visible: readonly SpeedMetricId[],
  slot: number,
  id: SpeedMetricId,
) => visible.map((current, i) => (i === slot ? id : current));

export const removeSlot = (visible: readonly SpeedMetricId[], slot: number) =>
  visible.filter((_, i) => i !== slot);

export const appendSlot = (
  visible: readonly SpeedMetricId[],
  id: SpeedMetricId,
) => [...visible, id];

/**
 * What a key does to the graph's time cursor: a slice to move to, "clear"
 * (Escape), or null when the key is not the graph's.
 */
export function graphKeyStep(
  key: string,
  current: number | undefined,
  last: number,
): number | "clear" | null {
  switch (key) {
    case "ArrowRight":
      return stepSlice(current, 1, last);
    case "ArrowLeft":
      return stepSlice(current, -1, last);
    case "Home":
      return 0;
    case "End":
      return last;
    case "Escape":
      return "clear";
    default:
      return null;
  }
}

const TOOLTIP_GAP = 14;
const TOOLTIP_FLIP_PX = 180;

/** The cursor tooltip sits right of the cursor, or left near the edge. */
export function cursorTooltipPosition(
  cursorX: number,
  plotWidth: number,
  top: number,
) {
  return cursorX > plotWidth - TOOLTIP_FLIP_PX
    ? { right: plotWidth - cursorX + TOOLTIP_GAP, top }
    : { left: cursorX + TOOLTIP_GAP, top };
}
