import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";
import { SettingsDialog } from "./settings/SettingsDialog";
import { useShellChrome } from "./state/hooks";
import "./shell.css";

export interface MyxShellProps {
  /** The app's part of the MyX name: "type" → MyXtype. */
  appName: string;
  /**
   * The app's sections of the settings overlay (after the shared General
   * one). They should change only the app's own slices.
   */
  settings?: ReactNode;
  /** Opens the profile (the user icon in the navigation). */
  onOpenProfile?: () => void;
  children: ReactNode;
}

/**
 * The frame every MyX app shares: navigation, the app's main, footer and
 * the settings overlay. In focused mode (from the store) the chrome fades.
 */
export function MyxShell({
  appName,
  settings,
  onOpenProfile,
  children,
}: MyxShellProps) {
  const { immersive } = useShellChrome();
  return (
    <div id="app">
      <Navigation
        appName={appName}
        immersive={immersive}
        onOpenProfile={onOpenProfile}
      />
      {children}
      <Footer immersive={immersive} />
      <SettingsDialog>{settings}</SettingsDialog>
    </div>
  );
}
