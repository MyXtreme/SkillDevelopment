import clsx from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { IconSlot } from "../iconMotion/IconSlot";
import { useIconMotion, type IconMotion } from "../iconMotion/useIconMotion";
import styles from "./icon-button.module.css";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type"> {
  /** Accessible name; icon buttons have no visible text. */
  label: string;
  /** Hover motion (see styles/icon-motion.css). */
  motion?: IconMotion;
  /** Optional one-shot motion played on click. */
  pressMotion?: IconMotion;
  /** "square": the shell's 3rem button. "bare": styling comes from className. */
  variant?: "square" | "bare";
  children: ReactNode;
}

/** A button showing one icon, with the MyX icon motion. */
export function IconButton({
  label,
  motion = "tilt",
  pressMotion,
  variant = "square",
  className,
  children,
  ...buttonProps
}: IconButtonProps) {
  const motionProps = useIconMotion(motion, pressMotion);
  return (
    <button
      type="button"
      className={clsx(variant === "square" && styles.square, className)}
      aria-label={label}
      {...motionProps}
      {...buttonProps}
    >
      <IconSlot>{children}</IconSlot>
    </button>
  );
}
