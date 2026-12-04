import type { TypingAnalysis } from "@myx/typing-core";
import { ResultActions } from "../actions/ResultActions";
import { MainCanvas } from "../canvas/MainCanvas";
import { HeroMetrics } from "../hero/HeroMetrics";
import { MetricsSheet } from "../metricsSheet/MetricsSheet";
import { Sidebar } from "../sidebar/Sidebar";
import { SidebarDock } from "../sidebar/SidebarDock";
import { useResultCard } from "./useResultCard";
import styles from "./result-card.module.css";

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
  const card = useResultCard(results);
  const sidebar = (
    <Sidebar results={results} words={card.words} docked={card.docked} />
  );

  return (
    <section className={styles.card} aria-label="Test results">
      <div className={styles.hero}>
        <HeroMetrics results={results} />
      </div>
      <div className={styles.canvas}>
        <MainCanvas results={results} states={card.states} words={card.words} />
      </div>
      {card.docked ? (
        <SidebarDock>{sidebar}</SidebarDock>
      ) : (
        <div className={styles.sidebar}>{sidebar}</div>
      )}
      <div className={styles.actions}>
        <ResultActions
          onRetry={onRetry}
          onNext={onNext}
          onOpenMetrics={card.openMetrics}
        />
      </div>
      <MetricsSheet
        results={results}
        open={card.metricsOpen}
        onClose={card.closeMetrics}
      />
    </section>
  );
}
