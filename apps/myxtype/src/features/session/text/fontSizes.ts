import type { FontSize } from "../preferences/typingPrefsSlice";

/**
 * The test text's size and line height per font-size preference. The line
 * height stays 1.5× the size; "large" is the original 4rem / 6rem.
 */
export const FONT_SIZE_SCALE: Record<FontSize, { font: string; line: string }> = {
  small: { font: "2.5rem", line: "3.75rem" },
  medium: { font: "3rem", line: "4.5rem" },
  large: { font: "4rem", line: "6rem" },
  xlarge: { font: "5rem", line: "7.5rem" },
};
