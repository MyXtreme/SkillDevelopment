import { useState, type AnimationEvent, type PointerEvent } from "react";

/**
 * Hover motions for icon buttons; the keyframes live in styles/icon-motion.css.
 * - tilt: the default, a slight lean right held while hovered.
 * - spin-ccw: one full counterclockwise turn.
 * - nudge-right: out to the right quickly, back slowly.
 * - unroll: the scroll grows taller and shows a third line, then settles.
 * - fly: the paper plane flies off along its 45° heading and out of the
 *   button; a fresh one glides in from the opposite side and lands.
 */
export type IconMotion = "tilt" | "spin-ccw" | "nudge-right" | "unroll" | "fly";

/** The animation whose end marks the end of a one-shot motion. */
const LEAD_ANIMATION: Partial<Record<IconMotion, string>> = {
  "spin-ccw": "icon-spin-ccw",
  "nudge-right": "icon-nudge-right",
  unroll: "icon-scroll-paper",
  fly: "icon-fly",
};

/**
 * Props to spread on the button. One-shot motions start on mouse hover and
 * always run to the end, so leaving mid-way never snaps the icon back, and
 * hovering again while one plays does not restart it.
 */
export function useIconMotion(motion: IconMotion = "tilt") {
  const [playing, setPlaying] = useState(false);
  const lead = LEAD_ANIMATION[motion];

  return {
    "data-motion": motion,
    "data-play": playing || undefined,
    onPointerEnter: lead
      ? (event: PointerEvent) => {
          if (event.pointerType === "mouse") setPlaying(true);
        }
      : undefined,
    onAnimationEnd: lead
      ? (event: AnimationEvent) => {
          if (event.animationName === lead) setPlaying(false);
        }
      : undefined,
  };
}
