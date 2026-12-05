import type { ReactNode } from "react";
import { IconSlot, useIconMotion, type IconMotion } from "@myx/ui";
import styles from "./config-bar.module.css";

interface ConfigButtonProps {
  /** Visible text; lowercased by the bar so it reads like a sentence. */
  label: string;
  /** Spoken name, when the visible label can be hidden or is too terse. */
  ariaLabel?: string;
  icon?: ReactNode;
  /** Hover motion of the icon (default: a slight tilt). */
  motion?: IconMotion;
  /** In effect: primary color, bolder. Off: secondary color. */
  on: boolean;
  /** The label shows next to the icon; otherwise the icon stands alone. */
  labelShown?: boolean;
  /** A small superscript "+" that appears while on (text modifiers). */
  mark?: boolean;
  pressed?: boolean;
  expanded?: boolean;
  controls?: string;
  onClick: () => void;
}

/** One bar button: icon, a label that folds away, an optional "+" mark. */
export function ConfigButton({
  label,
  ariaLabel,
  icon,
  motion = "tilt",
  on,
  labelShown = true,
  mark = false,
  pressed,
  expanded,
  controls,
  onClick,
}: ConfigButtonProps) {
  const motionProps = useIconMotion(motion);

  return (
    <button
      type="button"
      className={styles.button}
      data-on={on}
      aria-label={ariaLabel ?? label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      aria-controls={controls}
      // Keep focus in the typing text.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      {...(icon ? motionProps : {})}
    >
      {icon && (
        <span className={styles.icon}>
          <IconSlot>{icon}</IconSlot>
          {mark && (
            <span className={styles.mark} data-shown={on} aria-hidden="true">
              +
            </span>
          )}
        </span>
      )}
      <span className={styles.collapse} data-open={labelShown}>
        <span className={styles.collapseInner}>
          <span className={styles.label}>{label}</span>
        </span>
      </span>
    </button>
  );
}
