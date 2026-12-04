import { Fragment, type ReactNode } from "react";
import clsx from "clsx";
import type { TypingAnalysis } from "../../analyzer";
import { formatToStringIfEmptyFill } from "../../../typingUtils/formatters";
import { useResultActions, useResultSync } from "../ResultSyncContext";
import type { DetailTab } from "../resultSyncStore";
import { DRAWER_ID, formatDrawerSeconds } from "./drawerStats";
import styles from "./folder-tabs.module.css";

interface HeroTab {
  id: DetailTab;
  title: string; // accessible name
  render: (results: TypingAnalysis) => ReactNode;
}

const HERO_TABS: readonly HeroTab[] = [
  {
    id: "speed",
    title: "Words per minute",
    render: (results) => (
      <>
        <span className={styles.label}>WPM</span>
        <span className={styles.value}>
          {formatToStringIfEmptyFill(results.speed.summary.wpm)}
        </span>
      </>
    ),
  },
  {
    id: "accuracy",
    title: "Accuracy",
    render: (results) => (
      <>
        <span className={styles.label}>ACC</span>
        <span className={styles.value}>
          {formatToStringIfEmptyFill(results.accuracy.standard)}
          <span className={styles.unit}>%</span>
        </span>
      </>
    ),
  },
  {
    id: "consistency",
    title: "Consistency and time away",
    render: (results) => (
      <span className={styles.combo}>
        <span className={styles.comboRow}>
          <span className={styles.label}>Consistency</span>
          <span className={styles.subValue}>
            {formatToStringIfEmptyFill(results.consistency.score)}
            <span className={styles.unit}>%</span>
          </span>
        </span>
        <span className={styles.comboRow}>
          <span className={styles.label}>AFK</span>
          <span className={styles.subValue}>
            {formatDrawerSeconds(results.engagement.afkMs)}
          </span>
        </span>
      </span>
    ),
  },
];

/** The headline pair sits over the canvas; the rest over the sidebar. */
const PRIMARY_TABS = HERO_TABS.filter((tab) => tab.id !== "consistency");
const SECONDARY_TABS = HERO_TABS.filter((tab) => tab.id === "consistency");

interface TabGroupProps {
  tabs: readonly HeroTab[];
  results: TypingAnalysis;
  activeTab: DetailTab | null;
  onToggle: (tab: DetailTab) => void;
}

function TabGroup({ tabs, results, activeTab, onToggle }: TabGroupProps) {
  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab);
  return (
    <>
      {tabs.map((tab, index) => (
        <Fragment key={tab.id}>
          {index > 0 && (
            <span
              className={styles.divider}
              data-hidden={index === activeIndex || index - 1 === activeIndex}
              aria-hidden="true"
            />
          )}
          <button
            type="button"
            data-tab={tab.id}
            className={clsx(styles.tab, tab.id === activeTab && styles.active)}
            aria-expanded={tab.id === activeTab}
            aria-controls={DRAWER_ID}
            aria-label={`${tab.title}: show details`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onToggle(tab.id)}
          >
            {tab.render(results)}
          </button>
        </Fragment>
      ))}
    </>
  );
}

/**
 * The hero numbers, resting on the card like folder tabs. The row shares the
 * body's columns: WPM and ACC as one pair over the canvas, consistency and
 * AFK over the sidebar.
 */
export function FolderTabs({ results }: { results: TypingAnalysis }) {
  const activeTab = useResultSync((state) => state.activeTab);
  const { toggleTab } = useResultActions();
  const secondaryActive = SECONDARY_TABS.some((tab) => tab.id === activeTab);

  return (
    <div
      className={clsx(styles.tabRow, activeTab && styles.tabRowOpen)}
      data-tab-row
      role="group"
      aria-label="Result summary"
    >
      <div className={styles.primary}>
        <TabGroup
          tabs={PRIMARY_TABS}
          results={results}
          activeTab={activeTab}
          onToggle={toggleTab}
        />
      </div>
      <div className={styles.secondary} data-active={secondaryActive}>
        <TabGroup
          tabs={SECONDARY_TABS}
          results={results}
          activeTab={activeTab}
          onToggle={toggleTab}
        />
      </div>
    </div>
  );
}
