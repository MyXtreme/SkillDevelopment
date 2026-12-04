import type { CSSProperties } from "react";

/**
 * Hands a value to CSS through a custom property, e.g. a data color as --c:
 * `style={cssVar("--c", "var(--mistake-miss)")}`.
 */
export const cssVar = (name: `--${string}`, value: string | number) =>
  ({ [name]: value }) as CSSProperties;
