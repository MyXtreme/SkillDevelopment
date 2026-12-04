import { RHYTHM_TYPES, type RhythmType } from "@myx/typing-core";

export interface RhythmMeta {
  label: string;
  /** A CSS custom property defined in styles/typing-tokens.css. */
  colorVar: string;
  description: string;
}

// Same six solid hues as the mistakes (the two never share a bar), one per
// type, in RHYTHM_TYPES order.
export const RHYTHM_META: Record<RhythmType, RhythmMeta> = {
  steady: {
    label: "Steady",
    colorVar: "var(--rhythm-steady)",
    description: "holding your pace",
  },
  acceleration: {
    label: "Acceleration",
    colorVar: "var(--rhythm-acceleration)",
    description: "speeding up",
  },
  slowdown: {
    label: "Slowdown",
    colorVar: "var(--rhythm-slowdown)",
    description: "slowing down",
  },
  erratic: {
    label: "Erratic",
    colorVar: "var(--rhythm-erratic)",
    description: "uneven key timing",
  },
  pause: {
    label: "Pause",
    colorVar: "var(--rhythm-pause)",
    description: "short hesitation",
  },
  afk: {
    label: "AFK",
    colorVar: "var(--rhythm-afk)",
    description: "away from the keyboard",
  },
};

export const RHYTHM_TYPES_IN_ORDER: readonly RhythmType[] = RHYTHM_TYPES;
