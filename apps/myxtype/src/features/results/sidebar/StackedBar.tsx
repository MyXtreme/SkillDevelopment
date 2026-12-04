import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { markColor } from "../presentation/markColor";
import styles from "./stacked-bar.module.css";

export interface BarSegment {
  key: string;
  share: number; // 0..1
  colorVar: string;
  label: string;
  /** Exact amount, e.g. "12" or "4.2s"; shown for the selected segment. */
  count: string;
  /** Share of the bar, e.g. "34%". */
  percent: string;
}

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

const MIN_VISIBLE_SHARE = 0.035;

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
  const rootRef = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState(false);
  // Scoped to the mode, so a new subject (view switch) starts unselected.
  const [selection, setSelection] = useState<{ mode: string; key: string } | null>(null);
  const selectedKey = selection?.mode === mode ? selection.key : null;
  const setSelectedKey = (key: string | null) =>
    setSelection(key === null ? null : { mode, key });

  const empty = segments.every((segment) => segment.share <= 0);
  const positions = Array.from({ length: slots }, (_, i) => segments[i]);
  const firstVisible = positions.findIndex((s) => s && s.share > 0);
  const legend = segments.filter((segment) => segment.share > 0);
  const selected = legend.find((segment) => segment.key === selectedKey);

  const select = (key: string | null) => {
    setSelectedKey(key);
    onSelect(key);
  };

  // Clicking anywhere outside the bar clears the selection.
  useEffect(() => {
    if (selectedKey === null) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setSelection(null);
        onSelect(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [selectedKey, onSelect]);

  const open = hovered && !empty;

  return (
    <section
      ref={rootRef}
      className={styles.root}
      aria-label={title}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setHovered(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && selectedKey !== null) {
          event.stopPropagation();
          select(null);
        }
      }}
    >
      <header className={styles.header}>
        <span className={styles.title}>{title}</span>
        {selected && (
          <span className={styles.selection}>
            <span
              className={styles.swatch}
              style={markColor(selected.colorVar)}
            />
            {selected.label} · {selected.percent}
          </span>
        )}
      </header>

      <div
        className={clsx(styles.track, empty && styles.trackEmpty)}
        role={empty ? undefined : "group"}
        aria-label={empty ? emptyLabel : `${title} segments`}
      >
        {positions.map((segment, index) => {
          const share = segment?.share ?? 0;
          const visible = segment !== undefined && share > 0;
          const isSelected = visible && segment.key === selectedKey;
          return (
            <span
              key={index}
              className={clsx(styles.segment, {
                [styles.dimmed]: selectedKey !== null && !isSelected,
                [styles.selected]: isSelected,
              })}
              style={{
                flexGrow: visible ? Math.max(share, MIN_VISIBLE_SHARE) : 0,
              }}
            >
              {visible && (
                <button
                  key={mode}
                  type="button"
                  className={clsx(
                    styles.fill,
                    index === firstVisible && styles.fillFirst,
                  )}
                  style={markColor(segment.colorVar)}
                  aria-pressed={isSelected}
                  aria-label={`${segment.label}: ${segment.count}, ${segment.percent}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => select(isSelected ? null : segment.key)}
                />
              )}
            </span>
          );
        })}
      </div>

      {open && (
        <div className={styles.tip} role="tooltip">
          <ul className={styles.rows}>
            {legend.map((segment) => {
              const active = segment.key === selectedKey;
              return (
                <li
                  key={`${mode}-${segment.key}`}
                  className={clsx(styles.row, {
                    [styles.rowActive]: active,
                    [styles.rowMuted]: selectedKey !== null && !active,
                  })}
                >
                  <span
                    className={styles.swatch}
                    style={markColor(segment.colorVar)}
                  />
                  <span className={styles.label}>{segment.label}</span>
                  {active && (
                    <span className={styles.value}>
                      {segment.count} · {segment.percent}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          {selectedKey === null && (
            <span className={styles.hint}>Click a segment for details</span>
          )}
        </div>
      )}
    </section>
  );
}
