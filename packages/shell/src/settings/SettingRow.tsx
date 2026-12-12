import type { ReactNode } from "react";
import styles from "./settings.module.css";

export interface SettingRowProps {
  /** The setting's name, on the left. */
  name: string;
  /** A short line under the name, when the effect is not obvious. */
  hint?: string;
  /** The control (Select, Toggle), on the right. */
  children: ReactNode;
}

/** One setting: its name on the left, its control on the right. */
export function SettingRow({ name, hint, children }: SettingRowProps) {
  return (
    <div className={styles.row}>
      <div className={styles.text}>
        <span className={styles.name}>{name}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>
      <div className={styles.control}>{children}</div>
    </div>
  );
}
