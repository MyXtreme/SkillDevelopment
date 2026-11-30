import { useId, useRef, useState } from "react";
import clsx from "clsx";
import type { FillTexture } from "../../accuracy/mistakeMeta";
import { markColor, textureClass } from "../textures";
import styles from "./stacked-bar.module.css";

export interface BarSegment {
  key: string;
  share: number; // 0..1
  colorVar: string;
  texture: FillTexture;
  label: string;
  value: string; // shown in the legend
  detail: string; // shown in the hover tooltip
}

interface StackedBarProps {
  title: string;
  /** What clicking does, e.g. "inspect passage". */
  actionHint: string;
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

/** A 100% bar that is also the switch between the card's two views. */
export function StackedBar({
  title,
  actionHint,
  slots,
  segments,
  emptyLabel,
  mode,
  onActivate,
  onHighlight,
}: StackedBarProps) {
  const legendId = useId();
  const trackRef = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState<{ key: string; x: number } | null>(
    null,
  );

  const empty = segments.every((segment) => segment.share <= 0);
  const positions = Array.from({ length: slots }, (_, i) => segments[i]);
  const legend = segments
    .filter((segment) => segment.share > 0)
    .sort((a, b) => b.share - a.share);
  const hoveredSegment = segments.find((s) => s.key === hovered?.key);

  const hover = (segment: BarSegment | null, element?: HTMLElement) => {
    onHighlight(segment?.key ?? null);
    const track = trackRef.current;
    if (!segment || !element || !track) {
      setHovered(null);
      return;
    }
    const box = track.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    setHovered({ key: segment.key, x: rect.left + rect.width / 2 - box.left });
  };

  const summary = legend.map((s) => `${s.label} ${s.value}`).join(", ");

  return (
    <section className={styles.root}>
      <button
        type="button"
        className={styles.button}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onActivate}
        aria-label={`${title}${summary ? `: ${summary}` : `: ${emptyLabel}`}. Activate to ${actionHint}.`}
      >
        <span className={styles.head}>
          <span key={mode} className={styles.title}>
            {title}
          </span>
          <span className={styles.hint} aria-hidden="true">
            <svg viewBox="0 0 12 10">
              <path d="M1 3h9M7.5 0.8 10 3 7.5 5.2M11 7H2M4.5 4.8 2 7l2.5 2.2" />
            </svg>
            <span className={styles.hintText}>{actionHint}</span>
          </span>
        </span>

        <span ref={trackRef} className={styles.track} aria-hidden="true">
          {positions.map((segment, index) => {
            const share = segment?.share ?? 0;
            return (
              <span
                key={index}
                className={clsx(styles.segment, {
                  [styles.dimmed]: hovered && hovered.key !== segment?.key,
                })}
                style={{
                  flexGrow: share > 0 ? Math.max(share, MIN_VISIBLE_SHARE) : 0,
                }}
                onPointerEnter={(event) =>
                  segment && share > 0 && hover(segment, event.currentTarget)
                }
                onPointerLeave={() => hover(null)}
              >
                {segment && share > 0 && (
                  <span
                    key={mode}
                    className={clsx(styles.fill, textureClass[segment.texture])}
                    style={markColor(segment.colorVar)}
                  />
                )}
              </span>
            );
          })}
          {empty && <span className={styles.empty}>{emptyLabel}</span>}
        </span>
      </button>

      {hovered && hoveredSegment && (
        <div className={styles.tip} style={{ left: hovered.x }} role="tooltip">
          <span className={styles.tipLabel}>{hoveredSegment.label}</span>
          <span>{hoveredSegment.detail}</span>
        </div>
      )}

      <ul id={legendId} className={styles.legend} aria-label={`${title} breakdown`}>
        {legend.map((segment) => (
          <li
            key={`${mode}-${segment.key}`}
            className={styles.legendRow}
            onPointerEnter={() => onHighlight(segment.key)}
            onPointerLeave={() => onHighlight(null)}
          >
            <span
              className={clsx(styles.swatch, textureClass[segment.texture])}
              style={markColor(segment.colorVar)}
              aria-hidden="true"
            />
            <span className={styles.legendLabel}>{segment.label}</span>
            <span className={styles.legendValue}>{segment.value}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
