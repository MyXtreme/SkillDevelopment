import { useState, type PointerEvent } from "react";
import type { SpeedMetricId, SpeedPoint, TimelineSlice } from "@myx/typing-core";
import { formatTime } from "@myx/utils";
import { useResultActions, useResultSync } from "../../state/hooks";
import { cursorTooltipPosition } from "./graphControls";
import type { PlotSize, SpeedGraphModel } from "./speedGraphModel";

const MARK_HIT_PX = 18;

interface OverlayOptions<K extends SpeedMetricId> {
  series: readonly SpeedPoint<K>[];
  slices: readonly TimelineSlice[];
  model: SpeedGraphModel<K>;
  plotSize: PlotSize;
}

/**
 * What the overlay draws from the shared hover (graph, minimap or keys):
 * the cursor, the line markers, the mistake marks and which tooltip shows.
 */
export function useGraphOverlay<K extends SpeedMetricId>({
  series,
  slices,
  model,
  plotSize,
}: OverlayOptions<K>) {
  const hover = useResultSync((state) => state.hover);
  const { setHover } = useResultActions();
  const [tickSlice, setTickSlice] = useState<number | null>(null);

  const sliceIndex = hover?.sliceIndex ?? -1;
  const slice = slices[sliceIndex];
  const point = slice ? series[slice.pointIndex] : undefined;
  const cursorX = point ? model.xToPx(point.t) : 0;
  const onTick = tickSlice !== null && tickSlice === sliceIndex;

  const cursor = point && {
    x: cursorX,
    top: model.plot.top,
    height: model.plot.bottom - model.plot.top,
    // On a mistake mark, the mark's own tooltip replaces the line markers.
    markers: onTick
      ? []
      : model.lines.map((line) => ({
          id: line.id,
          y: model.yToPx(point[line.id]),
          color: line.color,
        })),
  };

  const marks = model.errorTicks.map((tick) => ({
    key: tick.sliceIndex,
    colorVar: tick.colorVar,
    active: tick.sliceIndex === sliceIndex,
    box: {
      left: tick.x - MARK_HIT_PX / 2,
      top: tick.y - MARK_HIT_PX / 2,
      width: MARK_HIT_PX,
      height: MARK_HIT_PX,
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      event.stopPropagation();
      setTickSlice(tick.sliceIndex);
      setHover({ source: "graph", sliceIndex: tick.sliceIndex });
    },
    onPointerLeave: () => setTickSlice(null),
  }));

  const tooltip =
    point && slice
      ? {
          position: cursorTooltipPosition(cursorX, plotSize.width, model.plot.top),
          time: formatTime(point.t),
          mistakes: slice.mistakes,
          /** On a mark: the mistakes; elsewhere: the speeds at the cursor. */
          onTick,
          speeds: model.tooltipFor(point),
          /** Keyboard users get the mistakes too, under the speeds. */
          showKeyboardMistakes:
            hover?.source === "keyboard" && slice.mistakes.length > 0,
        }
      : null;

  return { cursor, marks, tooltip };
}
