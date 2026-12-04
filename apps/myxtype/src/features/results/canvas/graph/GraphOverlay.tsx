import clsx from "clsx";
import { X } from "lucide-react";
import type { SpeedMetricId, SpeedPoint, TimelineSlice } from "@myx/typing-core";
import { cssVar } from "../../presentation/cssVar";
import { MistakeTooltip } from "../MistakeTooltip";
import { SpeedTooltip } from "./SpeedGraphView";
import type { PlotSize, SpeedGraphModel } from "./speedGraphModel";
import { useGraphOverlay } from "./useGraphOverlay";
import styles from "./graph-overlay.module.css";

const MARK_PX = 10;

interface GraphOverlayProps<K extends SpeedMetricId> {
  series: readonly SpeedPoint<K>[];
  slices: readonly TimelineSlice[];
  model: SpeedGraphModel<K>;
  plotSize: PlotSize;
}

/**
 * Everything drawn over the chart from shared state: the cursor and tooltip
 * (whoever moved the hover, graph or minimap), and the mistake marks, placed
 * on their own right-hand scale (mistakes per second), each with its own
 * pointer target.
 */
export function GraphOverlay<K extends SpeedMetricId>(props: GraphOverlayProps<K>) {
  const { cursor, marks, tooltip } = useGraphOverlay(props);

  return (
    <div className={styles.overlay}>
      {cursor && (
        <>
          <div
            className={styles.cursor}
            style={{ left: cursor.x, top: cursor.top, height: cursor.height }}
          />
          {cursor.markers.map((marker) => (
            <span
              key={marker.id}
              className={styles.marker}
              style={{ left: cursor.x, top: marker.y, background: marker.color }}
            />
          ))}
        </>
      )}

      {marks.map((mark) => (
        <span
          key={mark.key}
          className={clsx(styles.hit, { [styles.hitActive]: mark.active })}
          style={{ ...cssVar("--c", mark.colorVar), ...mark.box }}
          onPointerMove={mark.onPointerMove}
          onPointerLeave={mark.onPointerLeave}
        >
          <X className={styles.mark} size={MARK_PX} aria-hidden="true" />
        </span>
      ))}

      {tooltip && (
        <div className={styles.tooltip} style={tooltip.position}>
          {tooltip.onTick ? (
            <MistakeTooltip heading={tooltip.time} mistakes={tooltip.mistakes} />
          ) : (
            <>
              <SpeedTooltip tooltip={tooltip.speeds} />
              {tooltip.showKeyboardMistakes && (
                <div className={styles.keyboardMistakes}>
                  <MistakeTooltip
                    heading="in this second"
                    mistakes={tooltip.mistakes}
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
