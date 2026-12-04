import type { TypingAnalysis } from "../../analyzer";
import type { CharState } from "../../accuracy/accuracyAnalyzer";
import type { PassageWord } from "../passageModel";
import { CANVAS_PANEL_ID, HERO_TAB_IDS } from "../heroMetrics/heroTabIds";
import { useResultSync } from "../ResultSyncContext";
import { InspectionView } from "./inspection/InspectionView";
import { ResultGraph } from "./ResultGraph";
import styles from "./main-canvas.module.css";

interface MainCanvasProps {
  results: TypingAnalysis;
  states: readonly CharState[];
  words: readonly PassageWord[];
}

/**
 * The panel the hero tabs switch: the speed graph under WPM, the annotated
 * passage under ACC.
 */
export function MainCanvas({ results, states, words }: MainCanvasProps) {
  const view = useResultSync((state) => state.view);
  return (
    <div
      id={CANVAS_PANEL_ID}
      className={styles.canvas}
      role="tabpanel"
      aria-labelledby={HERO_TAB_IDS[view]}
    >
      <div key={view} className={styles.view}>
        {view === "graph" ? (
          <ResultGraph results={results} />
        ) : (
          <InspectionView results={results} states={states} words={words} />
        )}
      </div>
    </div>
  );
}
