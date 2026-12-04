import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";
import { useShellChrome } from "./state/hooks";
import "./shell.css";

export interface MyxShellProps {
  /** The app's part of the MyX name: "type" → MyXtype. */
  appName: string;
  children: ReactNode;
}

/**
 * The frame every MyX app shares: navigation, the app's main, footer. In
 * focused mode (from the store) the chrome fades out.
 */
export function MyxShell({ appName, children }: MyxShellProps) {
  const { immersive, theme } = useShellChrome();
  return (
    <div id="app" data-theme={theme}>
      <Navigation appName={appName} immersive={immersive} />
      {children}
      <Footer immersive={immersive} />
    </div>
  );
}
