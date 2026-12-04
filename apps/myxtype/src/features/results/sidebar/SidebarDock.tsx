import type { ReactNode } from "react";
import { useDisclosure } from "@myx/hooks";
import styles from "./sidebar-dock.module.css";

const PANEL_ID = "rc-sidebar-dock";

/**
 * Narrow screens: the sidebar leaves the row and waits behind a tab on the
 * right edge of the screen. The tab slides the panel in over the page.
 */
export function SidebarDock({ children }: { children: ReactNode }) {
  const { open, toggle, rootProps } = useDisclosure();

  return (
    <div {...rootProps} className={styles.dock} data-open={open}>
      <button
        type="button"
        className={styles.handle}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={open ? "Hide breakdown" : "Show breakdown and passage map"}
        onClick={toggle}
      >
        <span className={styles.grip} aria-hidden="true" />
      </button>
      <div id={PANEL_ID} className={styles.panel} inert={!open}>
        {children}
      </div>
    </div>
  );
}
