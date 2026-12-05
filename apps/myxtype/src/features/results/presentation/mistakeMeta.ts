import { MISTAKE_TYPES, type MistakeType } from "@myx/typing-core";

export interface MistakeMeta {
  label: string;
  /** A CSS custom property defined in styles/typing-tokens.css. */
  colorVar: string;
}

// Seven solid hues, one per type, in MISTAKE_TYPES order. That order is also
// the stacked bar's slot order, which the palette's adjacent-pair validation
// assumes.
export const MISTAKE_META: Record<MistakeType, MistakeMeta> = {
  incorrect: { label: "Incorrect", colorVar: "var(--mistake-incorrect)" },
  transposed: { label: "Transposed", colorVar: "var(--mistake-transposed)" },
  miss: { label: "Missed", colorVar: "var(--mistake-miss)" },
  doubleTap: { label: "Double tap", colorVar: "var(--mistake-double-tap)" },
  repeated: { label: "Repeated", colorVar: "var(--mistake-repeated)" },
  spam: { label: "Spam", colorVar: "var(--mistake-spam)" },
  extra: { label: "Extra", colorVar: "var(--mistake-extra)" },
};

export const MISTAKE_TYPES_IN_ORDER: readonly MistakeType[] = MISTAKE_TYPES;

export const mistakeLabel = (type: MistakeType) => MISTAKE_META[type].label;

/** Whitespace made visible, for diffs. */
export function visibleCharacter(character: string): string {
  if (character === " ") return "␣";
  if (character === "\n") return "↵";
  if (character === "\t") return "⇥";
  if (character === "") return "∅";
  return character;
}
