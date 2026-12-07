import type {
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  Ref,
} from "react";
import { IconSlot, useIconMotion, type IconMotion } from "@myx/ui";
import styles from "./config-bar.module.css";

interface ConfigButtonProps {
  ref?: Ref<HTMLButtonElement>;
  /** Visible text; lowercased by the bar so it reads like a sentence. */
  label: string;
  /** A number that sits right after the label (e.g. time 30). */
  value?: string | number;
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
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
  onKeyUp?: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

/** One bar button: icon, a label that folds away, an optional "+" mark. */
export function ConfigButton({
  ref,
  label,
  value,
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
  onKeyDown,
  onKeyUp,
}: ConfigButtonProps) {
  const motionProps = useIconMotion(motion);

  return (
    <button
      ref={ref}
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
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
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
          {value !== undefined && (
            <span className={styles.value}>{value}</span>
          )}
        </span>
      </span>
    </button>
  );
}
