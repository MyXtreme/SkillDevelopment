import type { HTMLAttributes, ReactNode, Ref } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatTime } from "@myx/utils";
import type { SpeedPoint, SpeedMetricId } from "@myx/typing-core";
import {
  ERROR_AXIS_WIDTH,
  PLOT_MARGIN,
  X_AXIS_HEIGHT,
  Y_AXIS_WIDTH,
  type PlannedLine,
  type PlotSize,
  type SpeedGraphModel,
  type TooltipModel,
} from "./speedGraphModel";
import { cssVar } from "../../presentation/cssVar";
import styles from "./speed-graph.module.css";

const AXIS_TICK = { fill: "var(--color-secondary)", fontSize: 11 };
const AXIS_LINE = { stroke: "var(--color-secondary)", strokeOpacity: 0.4 };
const LINE_OPACITY = 0.85;

export function LineSample({
  line,
  strokeWidth = line.strokeWidth,
}: {
  line: PlannedLine;
  /** Overrides the plotted width, e.g. for a bolder legend swatch. */
  strokeWidth?: number;
}) {
  return (
    <svg className={styles.sample} viewBox="0 0 22 6" aria-hidden="true">
      <line
        x1="2"
        y1="3"
        x2="20"
        y2="3"
        stroke={line.color}
        strokeWidth={strokeWidth}
        strokeDasharray={line.strokeDasharray}
        strokeLinecap={line.strokeLinecap}
      />
    </svg>
  );
}

/** Legend swatch: a touch heavier than the plotted line so the color
    reads at this small size. */
export function LegendSample({ line }: { line: PlannedLine }) {
  return <LineSample line={line} strokeWidth={line.strokeWidth + 0.5} />;
}

export function SpeedTooltip({ tooltip }: { tooltip: TooltipModel }) {
  return (
    <div className={styles.tooltip}>
      <div className={styles.tooltipTime}>{tooltip.time}</div>
      {tooltip.rows.map((row) => (
        <div key={row.id} className={styles.tooltipRow}>
          <span className={styles.swatch} style={cssVar("--line-color", row.color)} />
          <span className={styles.tooltipLabel}>{row.label}</span>
          <span className={styles.tooltipValue}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}

interface SpeedGraphViewProps<K extends SpeedMetricId> {
  series: readonly SpeedPoint<K>[];
  model: SpeedGraphModel<K>;
  plotSize: PlotSize;
  plotRef: Ref<HTMLDivElement>;
  gradientId: string;
  /** The legend row: plain labels, or the result card's dropdowns. */
  legend?: ReactNode;
  /** Drawn over the plot: cursor, tooltip, error lane. */
  overlay?: ReactNode;
  plotProps?: HTMLAttributes<HTMLDivElement>;
}

/** Pure rendering: everything it shows was decided in the model. */
export function SpeedGraphView<K extends SpeedMetricId>({
  series,
  model,
  plotSize,
  plotRef,
  gradientId,
  legend,
  overlay,
  plotProps,
}: SpeedGraphViewProps<K>) {
  return (
    <div className={styles.root}>
      <div className={styles.head}>
        {legend ?? (
          <div className={styles.legend}>
            {model.lines.map((line) => (
              <span key={line.id} className={styles.legendItem}>
                <LineSample line={line} />
                {line.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div ref={plotRef} className={styles.plot} {...plotProps}>
        <div className={styles.plotInner}>
          {plotSize.width > 0 && plotSize.height > 0 && (
            <AreaChart
              width={plotSize.width}
              height={plotSize.height}
              data={series as SpeedPoint<K>[]}
              // Room on the right for the mistakes scale, drawn below.
              margin={{
                ...PLOT_MARGIN,
                right: PLOT_MARGIN.right + ERROR_AXIS_WIDTH,
              }}
            >
              <defs>
                {model.fillLine && (
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={model.fillLine.color}
                      stopOpacity={0.14}
                    />
                    <stop
                      offset="100%"
                      stopColor={model.fillLine.color}
                      stopOpacity={0}
                    />
                  </linearGradient>
                )}
              </defs>

              <CartesianGrid
                vertical={false}
                stroke="var(--color-secondary)"
                strokeOpacity={0.25}
                strokeDasharray="2 6"
              />
              <XAxis
                dataKey="t"
                type="number"
                domain={model.x.domain}
                ticks={model.x.ticks}
                interval={0}
                height={X_AXIS_HEIGHT}
                tickFormatter={formatTime}
                tick={AXIS_TICK}
                tickMargin={8}
                tickLine={false}
                axisLine={AXIS_LINE}
              />
              <YAxis
                width={Y_AXIS_WIDTH}
                domain={model.y.domain}
                ticks={model.y.ticks}
                interval={0}
                allowDecimals={false}
                tick={AXIS_TICK}
                tickMargin={8}
                tickLine={false}
                axisLine={false}
              />

              {model.drawOrder.map((line) => (
                <Area
                  key={line.id}
                  type={model.curve}
                  dataKey={line.id}
                  stroke={line.color}
                  // Softer than the hero numbers: the graph supports the score.
                  strokeOpacity={LINE_OPACITY}
                  strokeWidth={line.strokeWidth}
                  strokeDasharray={line.strokeDasharray}
                  strokeLinecap={line.strokeLinecap}
                  fill={line.filled ? `url(#${gradientId})` : "none"}
                  // The axis floor, not zero: it may start above 0.
                  baseValue="dataMin"
                  dot={false}
                  activeDot={false}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          )}
        </div>
        {plotSize.width > 0 && model.errors.ticks.length > 0 && (
          <div
            className={styles.errorAxis}
            style={{ left: model.plot.right, width: ERROR_AXIS_WIDTH }}
            aria-hidden="true"
          >
            {model.errors.ticks.map((tick) => (
              <span
                key={tick}
                className={styles.errorTick}
                style={{ top: model.errorToPx(tick) }}
              >
                {tick}
              </span>
            ))}
          </div>
        )}
        {plotSize.width > 0 && overlay}
      </div>
    </div>
  );
}
