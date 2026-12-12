import { useLayoutEffect } from "react";
import { useSelector } from "react-redux";
import type { Theme } from "./preferencesSlice";
import { selectIsImmersive, selectTheme } from "./shellReducer";

/**
 * Puts the theme on <html>, before paint. Tokens derived from the theme
 * inks are computed on :root, so the attribute must sit there too.
 */
export function useDocumentTheme(theme: Theme) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    return () => {
      delete root.dataset.theme;
    };
  }, [theme]);
}

/** What the shell frame needs from the store; applies the theme. */
export function useShellChrome() {
  const immersive = useSelector(selectIsImmersive);
  const theme = useSelector(selectTheme);
  useDocumentTheme(theme);
  return { immersive, theme };
}
