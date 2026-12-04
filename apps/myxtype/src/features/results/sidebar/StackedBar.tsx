import clsx from "clsx";
import { cssVar } from "../presentation/cssVar";
import type { BarSegment } from "./stackedBarLayout";
import { useStackedBar } from "./useStackedBar";
import styles from "./stacked-bar.module.css";

export type { BarSegment } from "./stackedBarLayout";

interface StackedBarProps {
  /** Names the data shown, e.g. "Rhythm"; shown above the bar. */
  title: string;
  /** Fixed slot count: segments keep their position so the bar can morph. */
  slots: number;
  segments: readonly BarSegment[];
  emptyLabel: string;
  /** Changes when the data changes subject: cross-fades the fills, clears the selection. */
  mode: string;
  /** The selected segment's key, or null when the selection is cleared. */
  onSelect: (key: string | null) => void;
}

/**
 * A compact 100% bar under a title. Hovering it shows a plain legend (color
 * and name); clicking a segment selects it: the rest dims, and the tooltip
 * gives that segment's exact amount and share. Click again, press Escape or
 * click elsewhere to clear.
 */
export function StackedBar({
  title,
  slots,
  segments,
  emptyLabel,
  mode,
  onSelect,
}: StackedBarProps) {
  const bar = useStackedBar({ slots, segments, mode, onSelect });

  return (
    <section {...bar.rootProps} className={styles.root} aria-label={title}>
      <header className={styles.header}>
        <span className={styles.title}>{title}</span>
        {bar.selected && (
          <span className={styles.selection}>
            <span
              className={styles.swatch}
              style={cssVar("--c", bar.selected.colorVar)}
            />
            {bar.selected.label} · {bar.selected.percent}
          </span>
        )}
      </header>

      <div
        className={clsx(styles.track, bar.empty && styles.trackEmpty)}
        role={bar.empty ? undefined : "group"}
        aria-label={bar.empty ? emptyLabel : `${title} segments`}
      >
        {bar.slots.map(({ index, segment, selected, dimmed, grow, first }) => (
          <span
            key={index}
            className={clsx(styles.segment, {
              [styles.dimmed]: dimmed,
              [styles.selected]: selected,
            })}
            style={{ flexGrow: grow }}
          >
            {segment && (
              <button
                key={mode}
                type="button"
                className={clsx(styles.fill, first && styles.fillFirst)}
                style={cssVar("--c", segment.colorVar)}
                aria-pressed={selected}
                aria-label={`${segment.label}: ${segment.count}, ${segment.percent}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => bar.toggle(segment.key)}
              />
            )}
          </span>
        ))}
      </div>

      {bar.tipOpen && (
        <div className={styles.tip} role="tooltip">
          <ul className={styles.rows}>
            {bar.legend.map(({ segment, active, muted }) => (
              <li
                key={`${mode}-${segment.key}`}
                className={clsx(styles.row, {
                  [styles.rowActive]: active,
                  [styles.rowMuted]: muted,
                })}
              >
                <span
                  className={styles.swatch}
                  style={cssVar("--c", segment.colorVar)}
                />
                <span className={styles.label}>{segment.label}</span>
                {active && (
                  <span className={styles.value}>
                    {segment.count} · {segment.percent}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {!bar.hasSelection && (
            <span className={styles.hint}>Click a segment for details</span>
          )}
        </div>
      )}
    </section>
  );
}
