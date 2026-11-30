import type { TypingAnalysis } from "../../analyzer";
import type { CharState } from "../../accuracy/accuracyAnalyzer";
import type { PassageWord } from "../passageModel";
import { useResultSync } from "../ResultSyncContext";
import { InspectionView } from "./inspection/InspectionView";
import { ResultGraph } from "./ResultGraph";
import styles from "./main-canvas.module.css";

interface MainCanvasProps {
  results: TypingAnalysis;
  states: readonly CharState[];
  words: readonly PassageWord[];
}

/** Graph by default; the typed passage in Inspection & Replay mode. */
export function MainCanvas({ results, states, words }: MainCanvasProps) {
  const view = useResultSync((state) => state.view);
  return (
    <div className={styles.canvas}>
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
