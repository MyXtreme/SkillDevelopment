import type { KeyboardEvent, PointerEvent } from "react";
import { useTypingContext } from "../../../context/TypingContext";
import type { TypingAnalysis } from "../../analyzer";
import { SpeedGraphView } from "../../speed/graph/speedGraph";
import { useSpeedGraph } from "../../speed/graph/useSpeedGraph";
import type {
  ActiveSpeedMetrics,
  SpeedMetricId,
} from "../../speed/speedMetrics";
import {
  useResultActions,
  useResultSnapshot,
} from "../ResultSyncContext";
import { GraphOverlay } from "./GraphOverlay";
import { LegendSample, LegendSelect } from "./LegendSelect";
import styles from "./main-canvas.module.css";

const MAX_LINES = 3;

const toActive = (ids: SpeedMetricId[]) =>
  ids.slice(0, MAX_LINES) as unknown as ActiveSpeedMetrics;

/** The speed graph inside the result card: synced hover, legend as controls. */
export function ResultGraph({ results }: { results: TypingAnalysis }) {
  const { series, visible } = results.speed;
  const { slices } = results.timeline;
  const graph = useSpeedGraph(series, visible, slices);
  const { model } = graph;

  const { typingState, typingAction } = useTypingContext();
  const { setHover, clearHover } = useResultActions();
  const snapshot = useResultSnapshot();

  // The selection is a result preference: it outlives this test.
  const setVisible = (ids: SpeedMetricId[]) => {
    if (ids.length === 0) return;
    const { resultConfig } = typingState;
    typingAction.setResultConfig({
      ...resultConfig,
      speed: { ...resultConfig.speed, visible: toActive(ids) },
    });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    if (x < model.plot.left - 8 || x > model.plot.right + 8) {
      clearHover("graph");
      return;
    }
    const index = model.indexAtPx(x);
    if (index >= 0) setHover({ source: "graph", sliceIndex: index });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = slices.length - 1;
    if (last < 0) return;
    const current = snapshot().hover?.sliceIndex;
    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = current === undefined ? 0 : Math.min(last, current + 1);
        break;
      case "ArrowLeft":
        next = current === undefined ? last : Math.max(0, current - 1);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      case "Escape":
        clearHover("keyboard");
        return;
      default:
        return;
    }
    event.preventDefault();
    setHover({ source: "keyboard", sliceIndex: next });
  };

  const legend = (
    <div className={styles.legend} role="group" aria-label="Plotted lines">
      {model.lines.map((line, slot) => (
        <LegendSelect
          key={slot}
          value={line.id}
          accent={slot === 0}
          sample={<LegendSample line={line} />}
          taken={visible.filter((id) => id !== line.id)}
          canRemove={visible.length > 1}
          onSelect={(id) =>
            setVisible(visible.map((current, i) => (i === slot ? id : current)))
          }
          onRemove={() => setVisible(visible.filter((_, i) => i !== slot))}
        />
      ))}
      {visible.length < MAX_LINES && (
        <LegendSelect
          value={null}
          taken={visible}
          canRemove={false}
          onSelect={(id) => setVisible([...visible, id])}
        />
      )}
    </div>
  );

  return (
    <SpeedGraphView
      series={series}
      model={model}
      plotSize={graph.plotSize}
      plotRef={graph.plotRef}
      gradientId={graph.gradientId}
      legend={legend}
      plotProps={{
        tabIndex: 0,
        role: "application",
        "aria-label":
          "Speed over time. Use left and right arrows to step through the test.",
        onPointerMove,
        onPointerLeave: () => clearHover("graph"),
        onKeyDown,
        onBlur: () => clearHover("keyboard"),
      }}
      overlay={
        <GraphOverlay
          series={series}
          slices={slices}
          model={model}
          plotSize={graph.plotSize}
        />
      }
    />
  );
}
