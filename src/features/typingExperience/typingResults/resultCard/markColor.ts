import type { CSSProperties } from "react";

/** Hands a data color to a mark through the --c custom property. */
export const markColor = (colorVar: string) =>
  ({ "--c": colorVar }) as CSSProperties;
