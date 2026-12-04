import { useRef, type KeyboardEvent, type ReactNode } from "react";
import clsx from "clsx";
import type { TypingAnalysis } from "../../analyzer";
import { formatToStringIfEmptyFill } from "../../../typingUtils/formatters";
import { useResultActions, useResultSync } from "../ResultSyncContext";
import type { ResultView } from "../resultSyncStore";
import { CANVAS_PANEL_ID, HERO_TAB_IDS } from "./heroTabIds";
import styles from "./hero-metrics.module.css";

interface HeroTab {
  view: ResultView;
  label: string;
  title: string; // accessible name
  value: (results: TypingAnalysis) => ReactNode;
}

/** Each headline number owns one canvas view: speed → graph, accuracy → passage. */
const HERO_TABS: readonly HeroTab[] = [
  {
    view: "graph",
    label: "WPM",
    title: "Words per minute: show the speed graph",
    value: (results) => formatToStringIfEmptyFill(results.speed.summary.wpm),
  },
  {
    view: "inspect",
    label: "ACC",
    title: "Accuracy: show the annotated passage",
    value: (results) => (
      <>
        {formatToStringIfEmptyFill(results.accuracy.standard)}
        <span className={styles.unit}>%</span>
      </>
    ),
  },
];

/**
 * The two primary numbers, stacked in the left column. They carry the most
 * weight on the card and double as the canvas tabs.
 */
export function HeroMetrics({ results }: { results: TypingAnalysis }) {
  const view = useResultSync((state) => state.view);
  const { setView } = useResultActions();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // Roving focus: arrows move between the two tabs and select them.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const current = HERO_TABS.findIndex((tab) => tab.view === view);
    const last = HERO_TABS.length - 1;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? last
          : event.key === "ArrowUp" || event.key === "ArrowLeft"
            ? (current - 1 + HERO_TABS.length) % HERO_TABS.length
            : (current + 1) % HERO_TABS.length;
    setView(HERO_TABS[next].view);
    refs.current[next]?.focus();
  };

  return (
    <div
      className={styles.metrics}
      role="tablist"
      aria-label="Result"
      aria-orientation="vertical"
      onKeyDown={onKeyDown}
    >
      {HERO_TABS.map((tab, index) => {
        const selected = tab.view === view;
        return (
          <button
            key={tab.view}
            ref={(element) => {
              refs.current[index] = element;
            }}
            id={HERO_TAB_IDS[tab.view]}
            type="button"
            role="tab"
            className={clsx(styles.tab, selected && styles.selected)}
            aria-selected={selected}
            aria-controls={CANVAS_PANEL_ID}
            aria-label={tab.title}
            tabIndex={selected ? 0 : -1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setView(tab.view)}
          >
            <span className={styles.label}>{tab.label}</span>
            <span className={styles.value}>{tab.value(results)}</span>
          </button>
        );
      })}
      <span className={styles.divider} aria-hidden="true" />
    </div>
  );
}
