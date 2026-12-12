import type { ReactNode } from "react";
import { CustomScroller } from "../scroller/CustomScroller";
import { useSheet } from "./useSheet";
import styles from "./sheet.module.css";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/**
 * A native modal dialog with a title, a close button and a custom-scrolled
 * body. Focus trap, Escape and the backdrop come with the <dialog>.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const { dialog, titleId } = useSheet(open, onClose);

  return (
    <dialog {...dialog} className={styles.sheet} aria-labelledby={titleId}>
      <header className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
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
      <div className={styles.body}>
        <CustomScroller ariaLabel={title}>
          <div className={styles.content}>{children}</div>
        </CustomScroller>
      </div>
    </dialog>
  );
}
