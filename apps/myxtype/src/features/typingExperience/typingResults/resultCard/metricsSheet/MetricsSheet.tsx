import { useEffect, useRef, type MouseEvent } from "react";
import type { TypingAnalysis } from "@myx/typing-core";
import { formatMetric, METRIC_GROUPS } from "./metricGroups";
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
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // A click on the backdrop lands on the dialog element itself.
  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.sheet}
      aria-labelledby="rc-metrics-title"
      onClose={onClose}
      onClick={onClick}
    >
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
          {METRIC_GROUPS.map((group) => {
            const lead = formatMetric(group.lead, results);
            return (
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
                    <span className={styles.leadValue}>{lead.value}</span>
                    <span className={styles.leadLabel}>{lead.label}</span>
                  </span>
                </div>
                <dl className={styles.rows}>
                  {group.stats.map((stat) => {
                    const { label, value } = formatMetric(stat, results);
                    return (
                      <div key={stat.id} className={styles.row} title={stat.hint}>
                        <dt className={styles.label}>{label}</dt>
                        <dd className={styles.value}>{value}</dd>
                      </div>
                    );
                  })}
                </dl>
              </section>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
