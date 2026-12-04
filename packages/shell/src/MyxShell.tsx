import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";
import { useShellChrome } from "./state/hooks";
import "./shell.css";

export interface MyxShellProps {
  /** The app's part of the MyX name: "type" → MyXtype. */
  appName: string;
  /** Opens the app's settings (the gear in the navigation). */
  onOpenSettings?: () => void;
  /** Opens the profile (the user icon in the navigation). */
  onOpenProfile?: () => void;
  children: ReactNode;
}

/**
 * The frame every MyX app shares: navigation, the app's main, footer. In
 * focused mode (from the store) the chrome fades out.
 */
export function MyxShell({
  appName,
  onOpenSettings,
  onOpenProfile,
  children,
}: MyxShellProps) {
  const { immersive, theme } = useShellChrome();
  return (
    <div id="app" data-theme={theme}>
      <Navigation
        appName={appName}
        immersive={immersive}
        onOpenSettings={onOpenSettings}
        onOpenProfile={onOpenProfile}
      />
      {children}
      <Footer immersive={immersive} />
    </div>
  );
}
