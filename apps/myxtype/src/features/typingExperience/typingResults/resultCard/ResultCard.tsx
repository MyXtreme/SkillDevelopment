import { useMemo, useState } from "react";
import type { TypingAnalysis } from "@myx/typing-core";
import { ResultActions } from "./actions/ResultActions";
import { MainCanvas } from "./canvas/MainCanvas";
import { HeroMetrics } from "./heroMetrics/HeroMetrics";
import { MetricsSheet } from "./metricsSheet/MetricsSheet";
import { buildPassageWords } from "./passageModel";
import { Sidebar } from "./sidebar/Sidebar";
import { SidebarDock } from "./sidebar/SidebarDock";
import { useMediaQuery } from "@myx/hooks";
import styles from "./result-card.module.css";

/** Must match the sidebar breakpoint in result-card.module.css. */
const SIDEBAR_DOCKED = "(max-width: 899px)";

interface ResultCardProps {
  results: TypingAnalysis;
  onRetry: () => void;
  onNext: () => void;
}

/**
 * The post-test summary, read left to right by weight: the headline numbers,
 * the canvas that backs them up, then the optional sidebar. Next actions run
 * underneath.
 */
export function ResultCard({ results, onRetry, onNext }: ResultCardProps) {
  const docked = useMediaQuery(SIDEBAR_DOCKED);
  const [metricsOpen, setMetricsOpen] = useState(false);

  const { characterStates, showUntypedCharacters, breakdown } = results.accuracy;
  const states = useMemo(
    () =>
      showUntypedCharacters
        ? characterStates
        : characterStates.filter((state) => state.typed !== null),
    [characterStates, showUntypedCharacters],
  );
  const words = useMemo(
    () => buildPassageWords(states, breakdown),
    [states, breakdown],
  );

  const sidebar = <Sidebar results={results} words={words} docked={docked} />;

  return (
    <section className={styles.card} aria-label="Test results">
      <div className={styles.hero}>
        <HeroMetrics results={results} />
      </div>
      <div className={styles.canvas}>
        <MainCanvas results={results} states={states} words={words} />
      </div>
      {docked ? (
        <SidebarDock>{sidebar}</SidebarDock>
      ) : (
        <div className={styles.sidebar}>{sidebar}</div>
      )}
      <div className={styles.actions}>
        <ResultActions
          onRetry={onRetry}
          onNext={onNext}
          onOpenMetrics={() => setMetricsOpen(true)}
        />
      </div>
      <MetricsSheet
        results={results}
        open={metricsOpen}
        onClose={() => setMetricsOpen(false)}
      />
    </section>
  );
}
