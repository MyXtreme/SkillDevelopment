import type { MistakeType } from "../../context/TypingContext";

/** How a data mark is filled, so identity never rests on color alone. */
export type FillTexture = "solid" | "hatch45" | "hatch135" | "cross" | "outline";
export type UnderlineStyle = "solid" | "dotted" | "dashed" | "double" | "wavy";

export interface MistakeMeta {
  label: string;
  /** A CSS custom property defined in styles/index.css. */
  colorVar: string;
  texture: FillTexture;
  underline: UnderlineStyle;
  order: number;
}

// Four hues, two textures: variants of a mistake share its hue
// (transposed ~ incorrect, spam ~ repeated). Validated against the
// parchment surface for colorblind separation.
export const MISTAKE_META: Record<MistakeType, MistakeMeta> = {
  incorrect: {
    label: "Incorrect",
    colorVar: "var(--mistake-incorrect)",
    texture: "solid",
    underline: "solid",
    order: 0,
  },
  transposed: {
    label: "Transposed",
    colorVar: "var(--mistake-incorrect)",
    texture: "hatch135",
    underline: "solid",
    order: 1,
  },
  miss: {
    label: "Missed",
    colorVar: "var(--mistake-miss)",
    texture: "solid",
    underline: "dashed",
    order: 2,
  },
  doubleTap: {
    label: "Double tap",
    colorVar: "var(--mistake-double-tap)",
    texture: "solid",
    underline: "dotted",
    order: 3,
  },
  repeated: {
    label: "Repeated",
    colorVar: "var(--mistake-repeated)",
    texture: "solid",
    underline: "double",
    order: 4,
  },
  spam: {
    label: "Spam",
    colorVar: "var(--mistake-repeated)",
    texture: "hatch45",
    underline: "wavy",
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
