import type { ReactNode } from "react";

/**
 * The box an icon's motion runs on (styles/icon-motion.css). Wrap the icon
 * of any button that spreads useIconMotion.
 */
export function IconSlot({ children }: { children: ReactNode }) {
  return <span className="icon-slot">{children}</span>;
}
