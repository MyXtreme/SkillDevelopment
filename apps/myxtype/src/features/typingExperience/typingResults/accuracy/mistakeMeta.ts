import type { MistakeType } from "../../context/TypingContext";

export interface MistakeMeta {
  label: string;
  /** A CSS custom property defined in styles/typing-tokens.css. */
  colorVar: string;
  order: number;
}

// Six solid hues, one per type. Order is also the stacked bar's slot order,
// which is what the palette's adjacent-pair validation assumes.
export const MISTAKE_META: Record<MistakeType, MistakeMeta> = {
  incorrect: {
    label: "Incorrect",
    colorVar: "var(--mistake-incorrect)",
    order: 0,
  },
  transposed: {
    label: "Transposed",
    colorVar: "var(--mistake-transposed)",
    order: 1,
  },
  miss: {
    label: "Missed",
    colorVar: "var(--mistake-miss)",
    order: 2,
  },
  doubleTap: {
    label: "Double tap",
    colorVar: "var(--mistake-double-tap)",
    order: 3,
  },
  repeated: {
    label: "Repeated",
    colorVar: "var(--mistake-repeated)",
    order: 4,
  },
  spam: {
    label: "Spam",
    colorVar: "var(--mistake-spam)",
    order: 5,
  },
};

export const MISTAKE_TYPES_IN_ORDER = (
  Object.keys(MISTAKE_META) as MistakeType[]
).sort((a, b) => MISTAKE_META[a].order - MISTAKE_META[b].order);

/** Whitespace made visible, for diffs. */
export function visibleCharacter(character: string): string {
  if (character === " ") return "␣";
  if (character === "\n") return "↵";
  if (character === "\t") return "⇥";
  if (character === "") return "∅";
  return character;
}
