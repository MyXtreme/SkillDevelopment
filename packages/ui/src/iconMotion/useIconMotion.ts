import { useState, type AnimationEvent, type PointerEvent } from "react";

/**
 * Icon button motions; the keyframes live in styles/icon-motion.css and run
 * on the IconSlot wrapped around the icon.
 * - tilt: the default, a slight lean right held while hovered.
 * - spin-ccw: one full counterclockwise turn.
 * - nudge-right: out to the right quickly, back slowly.
 * - nudge-up-right: the same along a 45° heading (the paper plane's).
 * - unroll: the scroll grows taller and shows a third line, then settles.
 * - fly: the paper plane flies off along its 45° heading and out of the
 *   button; a fresh one glides in from the opposite side and lands.
 * - tick: the clock's minute hand makes one full turn (ClockIcon).
 * - hop: the whole-word baseline lifts, the letters jump off it and land
 *   back on it, then both settle (WholeWordIcon).
 */
export type IconMotion =
  | "tilt"
  | "spin-ccw"
  | "nudge-right"
  | "nudge-up-right"
  | "unroll"
  | "fly"
  | "tick"
  | "hop";

/** One-shot motions, by the animation whose end marks their end. */
const ONE_SHOT: Partial<Record<IconMotion, string>> = {
  "spin-ccw": "icon-spin-ccw",
  "nudge-right": "icon-nudge-right",
  "nudge-up-right": "icon-nudge-up-right",
  unroll: "icon-scroll-paper",
  fly: "icon-fly",
  tick: "icon-clock-minute",
  hop: "icon-word-letters",
};

/**
 * Props to spread on the button. `hover` plays on mouse hover, `press`
 * (optional) on click and takes over from a hover motion mid-way. A one-shot
 * motion always runs to its end, so leaving mid-way never snaps the icon
 * back, and hovering again while one plays does not restart it.
 */
export function useIconMotion(hover: IconMotion = "tilt", press?: IconMotion) {
  const [playing, setPlaying] = useState<IconMotion | null>(null);

  return {
    "data-motion": hover,
    "data-play": playing ?? undefined,
    onPointerEnter: (event: PointerEvent) => {
      if (
        event.pointerType === "mouse" &&
        playing === null &&
        ONE_SHOT[hover]
      ) {
        setPlaying(hover);
      }
    },
    onClickCapture: press ? () => setPlaying(press) : undefined,
    onAnimationEnd: (event: AnimationEvent) => {
      if (playing && event.animationName === ONE_SHOT[playing]) {
        setPlaying(null);
      }
    },
  };
}
