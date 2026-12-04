import type { TypingAnalysis } from "@myx/typing-core";
import type { PassageWord } from "../passageModel";
import { PassageMinimap } from "./PassageMinimap";
import { StackedBar } from "./StackedBar";
import { useSidebar } from "./useSidebar";
import styles from "./sidebar.module.css";

const SLOTS = 6;

interface SidebarProps {
  results: TypingAnalysis;
  words: readonly PassageWord[];
  /** In the edge dock on narrow screens, not beside the canvas. */
  docked?: boolean;
}

/** Breakdown bar on top (rhythm with the graph, mistakes with the passage); the minimap takes the rest. */
export function Sidebar({ results, words, docked = false }: SidebarProps) {
  const bar = useSidebar(results);

  return (
    <aside
      className={styles.sidebar}
      data-docked={docked}
      aria-label="Breakdown and passage map"
    >
      <StackedBar
        title={bar.title}
        slots={SLOTS}
        segments={bar.segments}
        emptyLabel={bar.emptyLabel}
        mode={bar.mode}
        onSelect={bar.onSelect}
      />
      <span className={styles.divider} aria-hidden="true" />
      <PassageMinimap
        words={words}
        timeline={results.timeline}
        rhythm={results.rhythm.segments}
      />
    </aside>
  );
}
