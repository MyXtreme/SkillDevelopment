import { useMediaQuery } from "./useMediaQuery";

const QUERY = "(prefers-reduced-motion: reduce)";

/** One-off check, for event handlers and effects. */
export const prefersReducedMotion = () => window.matchMedia(QUERY).matches;

/** Live preference, re-renders when the user changes it. */
export function useReducedMotion(): boolean {
  return useMediaQuery(QUERY);
}
