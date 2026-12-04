import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";
import "./shell.css";

export interface MyxShellProps {
  /** The app's part of the MyX name: "type" → MyXtype. */
  appName: string;
  /** Focused mode: chrome fades out while the user works. */
  immersive: boolean;
  children: ReactNode;
}

/** The frame every MyX app shares: navigation, the app's main, footer. */
export function MyxShell({ appName, immersive, children }: MyxShellProps) {
  return (
    <div id="app">
      <Navigation appName={appName} immersive={immersive} />
      {children}
      <Footer immersive={immersive} />
    </div>
  );
}
