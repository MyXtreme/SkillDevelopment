import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import styles from "./sidebar-dock.module.css";

const PANEL_ID = "rc-sidebar-dock";

/**
 * Narrow screens: the sidebar leaves the row and waits behind a tab on the
 * right edge of the screen. The tab slides the panel in over the page.
 */
export function SidebarDock({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);

  // A click anywhere outside the panel closes it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!dockRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div
      ref={dockRef}
      className={styles.dock}
      data-open={open}
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        className={styles.handle}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={open ? "Hide breakdown" : "Show breakdown and passage map"}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.grip} aria-hidden="true" />
      </button>
      <div id={PANEL_ID} className={styles.panel} inert={!open}>
        {children}
      </div>
    </div>
  );
}
