import type { CSSProperties, Ref } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SpeedAnalysis, SpeedPoint } from "../speedAnalyzer";
import type { SpeedMetricId } from "../speedMetrics";
import {
  PLOT_MARGIN,
  X_AXIS_HEIGHT,
  Y_AXIS_WIDTH,
  type PlannedLine,
  type PlotSize,
  type SpeedGraphModel,
  type TooltipModel,
} from "./speedGraphModel";
import { useSpeedGraph } from "./useSpeedGraph";
import styles from "./speed-graph.module.css";
import { formatTime } from "../../../typingUtils/formatters";

const AXIS_TICK = { fill: "var(--color-secondary)", fontSize: 11 };
const AXIS_LINE = { stroke: "var(--color-secondary)", strokeOpacity: 0.4 };
const TOOLTIP_CURSOR = {
  stroke: "var(--color-secondary)",
  strokeOpacity: 0.5,
  strokeDasharray: "3 3",
};

const lineColor = (color: string) =>
  ({ "--line-color": color }) as CSSProperties;

function LineSample({ line }: { line: PlannedLine }) {
  return (
    <svg className={styles.sample} viewBox="0 0 22 6" aria-hidden="true">
      <line
        x1="2"
        y1="3"
        x2="20"
        y2="3"
        stroke={line.color}
        strokeWidth={line.strokeWidth}
        strokeDasharray={line.strokeDasharray}
        strokeLinecap={line.strokeLinecap}
      />
    </svg>
  );
}

export function SpeedTooltip({ tooltip }: { tooltip: TooltipModel }) {
  return (
    <div className={styles.tooltip}>
      <div className={styles.tooltipTime}>{tooltip.time}</div>
      {tooltip.rows.map((row) => (
        <div key={row.id} className={styles.tooltipRow}>
          <span className={styles.swatch} style={lineColor(row.color)} />
          <span className={styles.tooltipValue}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}

interface SpeedGraphViewProps {
  series: readonly SpeedPoint[];
  model: SpeedGraphModel;
  plotSize: PlotSize;
  plotRef: Ref<HTMLDivElement>;
  gradientId: string;
  onToggle: (id: SpeedMetricId) => void;
}

/** Pure rendering: everything it shows was decided in the model. */
export function SpeedGraphView({
  series,
  model,
  plotSize,
  plotRef,
  gradientId,
  onToggle,
}: SpeedGraphViewProps) {
  return (
    <div className={styles.root}>
      <div className={styles.head}>
        <span className={styles.title}>speed</span>

        <div className={styles.legend}>
          {model.lines.map((line) => (
            <button
              key={line.id}
              type="button"
              className={styles.chip}
              aria-pressed="true"
              disabled={!line.removable}
              onClick={() => onToggle(line.id)}
            >
              <LineSample line={line} />
              {line.label}
            </button>
          ))}
        </div>

        <details className={styles.picker}>
          <summary className={styles.pickerSummary}>
            {model.pickerSummary}
          </summary>
          <div className={styles.pickerBody}>
            {model.picker.map((group) => (
              <div
                key={group.group}
                className={styles.pickerGroup}
                role="group"
                aria-label={group.label}
              >
                <span className={styles.pickerGroupLabel}>{group.label}</span>
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.chip}
                    aria-pressed={item.active}
                    disabled={item.disabled}
                    onClick={() => onToggle(item.id)}
                  >
                    {item.line && <LineSample line={item.line} />}
                    {item.label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </details>
      </div>

      <div ref={plotRef} className={styles.plot}>
        <div className={styles.plotInner}>
          {plotSize.width > 0 && plotSize.height > 0 && (
            <AreaChart
              width={plotSize.width}
              height={plotSize.height}
              data={series as SpeedPoint[]}
              margin={PLOT_MARGIN}
            >
              <defs>
                {model.fillLine && (
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={model.fillLine.color}
                      stopOpacity={0.3}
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

              <Tooltip
                cursor={TOOLTIP_CURSOR}
                isAnimationActive={false}
                offset={16}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <SpeedTooltip
                      tooltip={model.tooltipFor(
                        payload[0].payload as SpeedPoint,
                      )}
                    />
                  ) : null
                }
              />

              {model.drawOrder.map((line) => (
                <Area
                  key={line.id}
                  type={model.curve}
                  dataKey={line.id}
                  stroke={line.color}
                  strokeWidth={line.strokeWidth}
                  strokeDasharray={line.strokeDasharray}
                  strokeLinecap={line.strokeLinecap}
                  fill={line.filled ? `url(#${gradientId})` : "none"}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: line.color,
                    stroke: "var(--color-bg)",
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          )}
        </div>
      </div>
    </div>
  );
}

interface SpeedGraphProps {
  /** `results.speed`: the series to plot and the metrics to start with. */
  speed: Pick<SpeedAnalysis, "series" | "visible">;
}

export function SpeedGraph({ speed }: SpeedGraphProps) {
  const graph = useSpeedGraph(speed.series, speed.visible);
  return (
    <SpeedGraphView
      series={speed.series}
      model={graph.model}
      plotSize={graph.plotSize}
      plotRef={graph.plotRef}
      gradientId={graph.gradientId}
      onToggle={graph.toggle}
    />
  );
}
