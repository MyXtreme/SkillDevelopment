import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import type { Store } from "@reduxjs/toolkit";

/**
 * An app's entry point in one call: renders the app into `container`
 * (#root by default) inside strict mode and the app's store.
 */
export function mountMyxApp(
  store: Store,
  app: ReactNode,
  container: HTMLElement | null = document.getElementById("root"),
) {
  if (!container) throw new Error("mountMyxApp: no container to render into");
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <Provider store={store}>{app}</Provider>
    </StrictMode>,
  );
  return root;
}
