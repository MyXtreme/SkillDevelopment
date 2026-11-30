import { useState } from "react";
import type { TypingAnalysis } from "../../analyzer";
import { useResultSync } from "../ResultSyncContext";
import type { DetailTab } from "../resultSyncStore";
import { DRAWER_ID, DRAWER_STATS, formatDrawerStat } from "./drawerStats";
import styles from "./metric-drawer.module.css";

const TAB_NAMES: Record<DetailTab, string> = {
  speed: "Speed details",
  accuracy: "Accuracy details",
  consistency: "Consistency details",
};

/** Pulls down under the tab row with the secondary stats of the open tab. */
export function MetricDrawer({ results }: { results: TypingAnalysis }) {
  const activeTab = useResultSync((state) => state.activeTab);
  // Keep the last tab's stats while the drawer folds shut.
  const [shownTab, setShownTab] = useState<DetailTab | null>(activeTab);
  if (activeTab !== null && activeTab !== shownTab) setShownTab(activeTab);

  const open = activeTab !== null;

  return (
    <div
      id={DRAWER_ID}
      className={styles.drawer}
      data-open={open}
      role="region"
      aria-label={shownTab ? TAB_NAMES[shownTab] : "Details"}
      inert={!open}
    >
      <div className={styles.clip}>
        {shownTab && (
          <dl className={styles.stats} key={shownTab}>
            {DRAWER_STATS[shownTab].map((stat) => {
              const { label, value } = formatDrawerStat(stat, results);
              return (
                <div key={stat.id} className={styles.stat} title={stat.hint}>
                  <dt className={styles.statLabel}>{label}</dt>
                  <dd className={styles.statValue}>{value}</dd>
                </div>
              );
            })}
          </dl>
        )}
      </div>
    </div>
  );
}
