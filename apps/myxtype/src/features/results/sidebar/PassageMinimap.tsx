import type { RhythmSegment, TimelineIndex } from "@myx/typing-core";
import { PASSAGE_ID, type PassageWord } from "../passageModel";
import { GUTTER, usePassageMinimap } from "./usePassageMinimap";
import styles from "./passage-minimap.module.css";

interface PassageMinimapProps {
  words: readonly PassageWord[];
  timeline: TimelineIndex;
  rhythm: readonly RhythmSegment[];
}

/**
 * An abstract, editor-style map of the passage: one strip per word, colored
 * where mistakes landed. In Graph mode it is bound to the graph's time
 * cursor both ways; in Inspection mode it is the passage's scrollbar.
 */
export function PassageMinimap({ words, timeline, rhythm }: PassageMinimapProps) {
  const { ref, ...map } = usePassageMinimap({ words, timeline, rhythm });
  const { inspect } = map;

  return (
    <div
      ref={ref}
      className={styles.minimap}
      data-mode={map.view}
      data-lit={map.lit}
      tabIndex={0}
      role={inspect ? "scrollbar" : "group"}
      aria-label={
        inspect
          ? "Passage minimap. Up and down arrows scroll the passage."
          : "Passage minimap. Up and down arrows step through time."
      }
      aria-controls={inspect ? PASSAGE_ID : undefined}
      aria-orientation={inspect ? "vertical" : undefined}
      aria-valuenow={inspect ? map.scrollPosition : undefined}
      aria-valuemin={inspect ? 0 : undefined}
      aria-valuemax={inspect ? map.scrollMax : undefined}
      {...map.handlers}
    >
      {map.ready && (
        <svg
          className={styles.svg}
          width={map.width}
          height={map.svgHeight}
          aria-hidden="true"
        >
          <g transform={`translate(${GUTTER} ${GUTTER})`}>
            {map.strips.map((strip) => (
              <rect
                key={strip.key}
                x={strip.x}
                y={strip.y}
                width={strip.width}
                height={strip.height}
                rx={Math.min(1, strip.height / 2)}
                style={{ fill: strip.colorVar }}
                opacity={strip.shownOpacity}
                className={styles.strip}
              />
            ))}
          </g>
        </svg>
      )}

      {map.ready && map.lens && (
        <div
          className={styles.lens}
          aria-hidden="true"
          style={{
            transform: `translateY(${map.lens.offset}px)`,
            height: map.lens.height,
          }}
        />
      )}
    </div>
  );
}
