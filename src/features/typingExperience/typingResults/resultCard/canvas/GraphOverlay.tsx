import { useState, type CSSProperties } from "react";
import clsx from "clsx";
import { formatTime } from "../../../typingUtils/formatters";
import type { SpeedPoint } from "../../speed/speedAnalyzer";
import type { SpeedMetricId } from "../../speed/speedMetrics";
import { SpeedTooltip } from "../../speed/graph/speedGraph";
import type {
  PlotSize,
  SpeedGraphModel,
} from "../../speed/graph/speedGraphModel";
import type { TimelineSlice } from "../../timeline/timelineIndex";
import { useResultActions, useResultSync } from "../ResultSyncContext";
import { markColor, textureClass } from "../textures";
import { MistakeTooltip } from "./MistakeTooltip";
import styles from "./graph-overlay.module.css";

const TOOLTIP_GAP = 14;
const TOOLTIP_FLIP_PX = 180;

interface GraphOverlayProps<K extends SpeedMetricId> {
  series: readonly SpeedPoint<K>[];
  slices: readonly TimelineSlice[];
  model: SpeedGraphModel<K>;
  plotSize: PlotSize;
}

/**
 * Everything drawn over the chart from shared state: the cursor and tooltip
 * (whoever moved the hover, graph or minimap), and the error lane with its
 * own pointer layer.
 */
export function GraphOverlay<K extends SpeedMetricId>({
  series,
  slices,
  model,
  plotSize,
}: GraphOverlayProps<K>) {
  const hover = useResultSync((state) => state.hover);
  const { setHover } = useResultActions();
  const [tickSlice, setTickSlice] = useState<number | null>(null);

  const sliceIndex = hover?.sliceIndex ?? -1;
  const slice = slices[sliceIndex];
  const point = slice ? series[slice.pointIndex] : undefined;
  const cursorX = point ? model.xToPx(point.t) : 0;
  const onTick = tickSlice !== null && tickSlice === sliceIndex;
  const flip = cursorX > plotSize.width - TOOLTIP_FLIP_PX;

  const tooltipStyle: CSSProperties = flip
    ? { right: plotSize.width - cursorX + TOOLTIP_GAP, top: model.plot.top }
    : { left: cursorX + TOOLTIP_GAP, top: model.plot.top };

  return (
    <div className={styles.overlay}>
      {point && (
        <>
          <div
            className={styles.cursor}
            style={{
              left: cursorX,
              top: model.plot.top,
              height: model.plot.bottom - model.plot.top,
            }}
          />
          {!onTick &&
            model.lines.map((line) => (
              <span
                key={line.id}
                className={styles.marker}
                style={{
                  left: cursorX,
                  top: model.yToPx(point[line.id]),
                  background: line.color,
                }}
              />
            ))}
        </>
      )}

      <div
        className={styles.lane}
        style={{
          left: 0,
          width: plotSize.width,
          top: model.plot.bottom - 24,
        }}
      >
        {model.errorTicks.map((tick) => (
          <span
            key={tick.sliceIndex}
            className={clsx(styles.hit, {
              [styles.hitActive]: tick.sliceIndex === sliceIndex,
            })}
            style={{ left: tick.hitLeft, width: tick.hitWidth }}
            onPointerMove={(event) => {
              event.stopPropagation();
              setTickSlice(tick.sliceIndex);
              setHover({ source: "graph", sliceIndex: tick.sliceIndex });
            }}
            onPointerLeave={() => setTickSlice(null)}
          >
            <span
              className={clsx(styles.tick, textureClass[tick.texture])}
              style={{
                ...markColor(tick.colorVar),
                left: tick.x - tick.hitLeft - 1,
                height: tick.height,
              }}
            />
          </span>
        ))}
      </div>

      {point && slice && (
        <div className={styles.tooltip} style={tooltipStyle}>
          {onTick ? (
            <MistakeTooltip
              heading={formatTime(point.t)}
              mistakes={slice.mistakes}
            />
          ) : (
            <>
              <SpeedTooltip tooltip={model.tooltipFor(point)} />
              {hover?.source === "keyboard" && slice.mistakes.length > 0 && (
                <div className={styles.keyboardMistakes}>
                  <MistakeTooltip
                    heading="in this second"
                    mistakes={slice.mistakes}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
