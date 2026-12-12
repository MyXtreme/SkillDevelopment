import type { ReactNode } from "react";
import styles from "./settings.module.css";

export interface SettingsSectionProps {
  title: string;
  children: ReactNode;
}

/** A titled group of setting rows in the settings overlay. */
export function SettingsSection({ title, children }: SettingsSectionProps) {
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>{title}</h3>
      <div className={styles.rows}>{children}</div>
    </section>
  );
}
