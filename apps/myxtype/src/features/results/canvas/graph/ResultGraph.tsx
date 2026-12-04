import type { TypingAnalysis } from "@myx/typing-core";
import { GraphOverlay } from "./GraphOverlay";
import { LegendSelect } from "./LegendSelect";
import { LegendSample, SpeedGraphView } from "./SpeedGraphView";
import { useResultGraph } from "./useResultGraph";
import styles from "../main-canvas.module.css";

/** The speed graph inside the result card: synced hover, legend as controls. */
export function ResultGraph({ results }: { results: TypingAnalysis }) {
  const graph = useResultGraph(results);

  const legend = (
    <div className={styles.legend} role="group" aria-label="Plotted lines">
      {graph.slots.map((slot, index) => (
        <LegendSelect
          key={index}
          value={slot.value}
          accent={slot.accent}
          sample={<LegendSample line={slot.line} />}
          taken={slot.taken}
          canRemove={slot.canRemove}
          onSelect={slot.onSelect}
          onRemove={slot.onRemove}
        />
      ))}
      {graph.addSlot && (
        <LegendSelect
          value={null}
          taken={graph.addSlot.taken}
          canRemove={false}
          onSelect={graph.addSlot.onSelect}
        />
      )}
    </div>
  );

  return (
    <SpeedGraphView
      series={graph.series}
      model={graph.model}
      plotSize={graph.plotSize}
      plotRef={graph.plotRef}
      gradientId={graph.gradientId}
      legend={legend}
      plotProps={graph.plotProps}
      overlay={
        <GraphOverlay
          series={graph.series}
          slices={graph.slices}
          model={graph.model}
          plotSize={graph.plotSize}
        />
      }
    />
  );
}
