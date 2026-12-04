import type { TypingAnalysis } from "@myx/typing-core";
import { useMetricsSheet } from "./useMetricsSheet";
import styles from "./metrics-sheet.module.css";

interface MetricsSheetProps {
  results: TypingAnalysis;
  open: boolean;
  onClose: () => void;
}

/**
 * Every secondary and third-level number, in scannable groups. A native
 * modal dialog: focus trap, Escape and the backdrop come with it.
 */
export function MetricsSheet({ results, open, onClose }: MetricsSheetProps) {
  const { dialog, groups } = useMetricsSheet(results, open, onClose);

  return (
    <dialog {...dialog} className={styles.sheet} aria-labelledby="rc-metrics-title">
      <div className={styles.panel}>
        <header className={styles.head}>
          <h2 id="rc-metrics-title" className={styles.title}>
            All metrics
          </h2>
          <button
            type="button"
            className={styles.close}
            aria-label="Close"
            onClick={onClose}
          >
            close
          </button>
        </header>

        <div className={styles.groups}>
          {groups.map((group) => (
            <section
              key={group.id}
              className={styles.group}
              aria-labelledby={`rc-metrics-${group.id}`}
            >
              <div className={styles.groupHead} title={group.lead.hint}>
                <h3 id={`rc-metrics-${group.id}`} className={styles.groupTitle}>
                  {group.title}
                </h3>
                <span className={styles.lead}>
                  <span className={styles.leadValue}>{group.lead.value}</span>
                  <span className={styles.leadLabel}>{group.lead.label}</span>
                </span>
              </div>
              <dl className={styles.rows}>
                {group.stats.map((stat) => (
                  <div key={stat.id} className={styles.row} title={stat.hint}>
                    <dt className={styles.label}>{stat.label}</dt>
                    <dd className={styles.value}>{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
