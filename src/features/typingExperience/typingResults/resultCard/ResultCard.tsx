import { useMemo, useRef, type KeyboardEvent } from "react";
import type { TypingAnalysis } from "../analyzer";
import { MainCanvas } from "./canvas/MainCanvas";
import { FolderTabs } from "./folderTabs/FolderTabs";
import { MetricDrawer } from "./folderTabs/MetricDrawer";
import { TabOutline } from "./folderTabs/TabOutline";
import { useTabGeometry } from "./folderTabs/useTabGeometry";
import { buildPassageWords } from "./passageModel";
import { useResultActions, useResultSync } from "./ResultSyncContext";
import { Sidebar } from "./sidebar/Sidebar";
import styles from "./result-card.module.css";

/**
 * The post-test summary: hero tabs on a shelf, a pull-down drawer, the
 * main canvas (graph or passage) and a sidebar that switches between them.
 */
export function ResultCard({ results }: { results: TypingAnalysis }) {
  const cardRef = useRef<HTMLElement>(null);
  const activeTab = useResultSync((state) => state.activeTab);
  const { closeTab } = useResultActions();
  const { geometry, open } = useTabGeometry(cardRef, activeTab);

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

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && activeTab) closeTab();
  };

  return (
    <section
      ref={cardRef}
      className={styles.card}
      aria-label="Test results"
      onKeyDown={onKeyDown}
    >
      <FolderTabs results={results} />
      <MetricDrawer results={results} />
      <div className={styles.body}>
        <MainCanvas results={results} states={states} words={words} />
        <Sidebar results={results} words={words} />
      </div>
      <TabOutline geometry={geometry} open={open} />
    </section>
  );
}
