import type { ReactNode } from "react";
import { Sheet } from "@myx/ui";
import { GeneralSettings } from "./GeneralSettings";
import { useSettingsOverlay } from "./useSettingsOverlay";
import styles from "./settings.module.css";

export interface SettingsDialogProps {
  /** The app's own sections, after the shared General one. */
  children?: ReactNode;
}

/**
 * The settings overlay every MyX app shares. General (shell) settings come
 * first; each app adds sections that change only its own slices.
 */
export function SettingsDialog({ children }: SettingsDialogProps) {
  const { open, onClose } = useSettingsOverlay();
  return (
    <Sheet open={open} onClose={onClose} title="Settings">
      <div className={styles.sections}>
        <GeneralSettings />
        {children}
      </div>
    </Sheet>
  );
}
