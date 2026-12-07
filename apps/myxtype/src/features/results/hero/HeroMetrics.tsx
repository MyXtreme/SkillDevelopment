import clsx from "clsx";
import type { TypingAnalysis } from "@myx/typing-core";
import { CANVAS_PANEL_ID } from "./heroTabs";
import { useHeroTabs } from "./useHeroTabs";
import styles from "./hero-metrics.module.css";

/**
 * The two primary numbers, stacked in the left column. They carry the most
 * weight on the card and double as the canvas tabs.
 */
export function HeroMetrics({ results }: { results: TypingAnalysis }) {
  const { tabs, onKeyDown } = useHeroTabs(results);
  const selectedIndex = tabs.findIndex((tab) => tab.selected);

  return (
    <div
      className={styles.metrics}
      role="tablist"
      aria-label="Result"
      aria-orientation="vertical"
      onKeyDown={onKeyDown}
    >
      {/* One shared selection that slides between the tabs: the canvas
          surface plus the accent hairline. */}
      <span
        className={styles.indicator}
        data-index={selectedIndex}
        aria-hidden="true"
      >
        <span className={styles.hairline} />
      </span>
      {tabs.map((tab) => (
        <button
          key={tab.view}
          ref={tab.ref}
          id={tab.id}
          type="button"
          role="tab"
          className={clsx(styles.tab, tab.selected && styles.selected)}
          aria-selected={tab.selected}
          aria-controls={CANVAS_PANEL_ID}
          aria-label={tab.title}
          tabIndex={tab.selected ? 0 : -1}
          onMouseDown={(event) => event.preventDefault()}
          onClick={tab.onSelect}
        >
          <span className={styles.label}>{tab.label}</span>
          <span className={styles.value}>
            {tab.number}
            {tab.unit && <span className={styles.unit}>{tab.unit}</span>}
          </span>
        </button>
      ))}
      <span className={styles.divider} aria-hidden="true" />
    </div>
  );
}
