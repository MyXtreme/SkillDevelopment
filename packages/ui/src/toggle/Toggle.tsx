import clsx from "clsx";
import styles from "./toggle.module.css";

export interface ToggleProps {
  /** What is switched ("Punctuation"); the accessible name. */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** An on/off switch styled like the Select trigger: a small track and On/Off. */
export function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={clsx(styles.toggle, { [styles.on]: checked })}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.track} aria-hidden="true">
        <span className={styles.knob} />
      </span>
      <span className={styles.state} aria-hidden="true">
        {checked ? "On" : "Off"}
      </span>
    </button>
  );
}
