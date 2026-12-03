import { useState } from "react";
import clsx from "clsx";
import { markColor } from "../markColor";
import styles from "./stacked-bar.module.css";

export interface BarSegment {
  key: string;
  share: number; // 0..1
  colorVar: string;
  label: string;
  /** Exact amount, e.g. "12" or "4.2s"; shown for the hovered segment. */
  count: string;
  /** Share of the bar, e.g. "34%". */
  percent: string;
}

interface StackedBarProps {
  /** Names the data shown, e.g. "Mistakes"; heads the tooltip. */
  title: string;
  /** Accessible name of what activating does, e.g. "switch to rhythm". */
  swapLabel: string;
  /** Fixed slot count: segments keep their position so the bar can morph. */
  slots: number;
  segments: readonly BarSegment[];
  emptyLabel: string;
  /** Changes when the data changes subject, to cross-fade the fills. */
  mode: string;
  onActivate: () => void;
  onHighlight: (key: string | null) => void;
}

const MIN_VISIBLE_SHARE = 0.035;

function SwapIcon() {
  return (
    <svg className={styles.swap} viewBox="0 0 14 13" aria-hidden="true">
      <path d="M2 4h10M9 1l3 3-3 3M12 9H2M5 6 2 9l3 3" />
    </svg>
  );
}

/**
 * A compact 100% bar that is also the switch between the card's two views.
 * Its legend lives in a tooltip: hovering the bar lists every category,
 * hovering a segment singles out its exact count and share.
 */
export function StackedBar({
  title,
  swapLabel,
  slots,
  segments,
  emptyLabel,
  mode,
  onActivate,
  onHighlight,
}: StackedBarProps) {
  const [open, setOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const empty = segments.every((segment) => segment.share <= 0);
  const positions = Array.from({ length: slots }, (_, i) => segments[i]);
  const firstVisible = positions.findIndex((s) => s && s.share > 0);
  const legend = segments.filter((segment) => segment.share > 0);

  const activate = (key: string | null) => {
    setActiveKey(key);
    onHighlight(key);
  };

  const summary = legend.map((s) => `${s.label} ${s.percent}`).join(", ");

  return (
    <section
      className={styles.root}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => {
        setOpen(false);
        activate(null);
      }}
    >
      <button
        type="button"
        className={styles.button}
        data-mode={mode}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onActivate}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={`${title}: ${summary || emptyLabel}. ${swapLabel}.`}
      >
        <span
          className={clsx(styles.track, empty && styles.trackEmpty)}
          aria-hidden="true"
        >
          {positions.map((segment, index) => {
            const share = segment?.share ?? 0;
            const visible = segment && share > 0;
            return (
              <span
                key={index}
                className={clsx(styles.segment, {
                  [styles.dimmed]: activeKey && activeKey !== segment?.key,
                })}
                style={{
                  flexGrow: visible ? Math.max(share, MIN_VISIBLE_SHARE) : 0,
                }}
                onPointerEnter={() => visible && activate(segment.key)}
                onPointerLeave={() => activate(null)}
              >
                {visible && (
                  <span
                    key={mode}
                    className={clsx(
                      styles.fill,
                      index === firstVisible && styles.fillFirst,
                    )}
                    style={markColor(segment.colorVar)}
                  />
                )}
              </span>
            );
          })}
        </span>
        <SwapIcon />
      </button>

      {open && (
        <div className={styles.tip} role="tooltip">
          <span className={styles.tipTitle}>{title}</span>
          {empty ? (
            <span className={styles.tipEmpty}>{emptyLabel}</span>
          ) : (
            <ul className={styles.rows}>
              {legend.map((segment) => {
                const active = segment.key === activeKey;
                return (
                  <li
                    key={`${mode}-${segment.key}`}
                    className={clsx(styles.row, {
                      [styles.rowActive]: active,
                      [styles.rowMuted]: activeKey !== null && !active,
                    })}
                  >
                    <span
                      className={styles.swatch}
                      style={markColor(segment.colorVar)}
                    />
                    <span className={styles.label}>{segment.label}</span>
                    <span className={styles.value}>
                      {active
                        ? `${segment.count} · ${segment.percent}`
                        : segment.percent}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
