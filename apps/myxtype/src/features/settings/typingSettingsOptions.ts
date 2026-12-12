import type { TypingActivity, TypingConfiguration } from "@myx/typing-core";
import type { SelectGroup } from "@myx/ui";
import { ACTIVITY_CHOICES, type ActivityDefinition } from "../activities/activities";
import {
  CARET_MOTIONS,
  FONT_SIZES,
  type CaretMotion,
  type FontSize,
  type VisibleLines,
} from "../session/preferences/typingPrefsSlice";
import type { ProgressAppearance } from "../session/progress/progressAppearance";

const FONT_SIZE_LABELS: Record<FontSize, string> = {
  small: "Small",
  medium: "Medium",
  large: "Large",
  xlarge: "Extra large",
};

const CARET_MOTION_LABELS: Record<CaretMotion, string> = {
  instant: "Instant",
  glide: "Glide",
  flow: "Flow",
};

export const FONT_SIZE_GROUPS: readonly SelectGroup<FontSize>[] = [
  { options: FONT_SIZES.map((size) => ({ value: size, label: FONT_SIZE_LABELS[size] })) },
];

export const CARET_MOTION_GROUPS: readonly SelectGroup<CaretMotion>[] = [
  {
    options: CARET_MOTIONS.map((motion) => ({
      value: motion,
      label: CARET_MOTION_LABELS[motion],
    })),
  },
];

export const VISIBLE_LINE_GROUPS: readonly SelectGroup<VisibleLines>[] = [
  {
    options: [
      { value: 2, label: "2 lines" },
      { value: 3, label: "3 lines" },
    ],
  },
];

export const ACTIVITY_GROUPS: readonly SelectGroup<TypingActivity>[] = [
  { options: ACTIVITY_CHOICES.map(({ id, label }) => ({ value: id, label })) },
];

/** Progress as one choice: the number, or a bar and the way it runs. */
export type ProgressChoice = "number" | "bar-grow" | "bar-shrink";

export const PROGRESS_GROUPS: readonly SelectGroup<ProgressChoice>[] = [
  {
    options: [
      { value: "number", label: "Number" },
      { value: "bar-grow", label: "Bar, filling" },
      { value: "bar-shrink", label: "Bar, draining" },
    ],
  },
];

export const progressChoice = ({
  variant,
  direction,
}: ProgressAppearance): ProgressChoice =>
  variant === "number" ? "number" : direction === "grow" ? "bar-grow" : "bar-shrink";

/** The number keeps the bar's last direction, for when it comes back. */
export const progressAppearanceFor = (
  choice: ProgressChoice,
  current: ProgressAppearance,
): ProgressAppearance =>
  choice === "number"
    ? { ...current, variant: "number" }
    : { variant: "bar", direction: choice === "bar-grow" ? "grow" : "shrink" };

/** Offered values plus the current one, if a saved value is off the list. */
const withCurrent = (values: readonly number[], current: number) =>
  values.includes(current) ? values : [...values, current].sort((a, b) => a - b);

/** How the test ends, as one choice: "time:30" (seconds) or "words:50". */
export type LengthChoice = `time:${number}` | `words:${number}`;

export const lengthChoice = (config: TypingConfiguration): LengthChoice =>
  config.completeOn === "timeEnd"
    ? `time:${config.duration}`
    : `words:${config.wordRange}`;

export function parseLengthChoice(choice: LengthChoice): {
  unit: "time" | "words";
  amount: number;
} {
  const [unit, amount] = choice.split(":");
  return { unit: unit === "time" ? "time" : "words", amount: Number(amount) };
}

/** The activity's durations and word counts, in two groups. */
export function lengthGroups(
  activity: ActivityDefinition,
  config: TypingConfiguration,
): SelectGroup<LengthChoice>[] {
  const timed = config.completeOn === "timeEnd";
  const durations = timed
    ? withCurrent(activity.durations, config.duration)
    : activity.durations;
  const wordRanges = timed
    ? activity.wordRanges
    : withCurrent(activity.wordRanges, config.wordRange);
  return [
    {
      label: "Time",
      options: durations.map((seconds) => ({
        value: `time:${seconds}` as const,
        label: `${seconds} seconds`,
      })),
    },
    {
      label: "Words",
      options: wordRanges.map((count) => ({
        value: `words:${count}` as const,
        label: `${count} words`,
      })),
    },
  ];
}

export const ROLLING_WINDOWS_SEC = [3, 5, 10] as const;
export const BURST_WINDOWS_SEC = [1, 2, 3, 5] as const;

/** A window length in seconds, the saved one kept on the list. */
export const secondsGroups = (
  values: readonly number[],
  current: number,
): SelectGroup<number>[] => [
  {
    options: withCurrent(values, current).map((seconds) => ({
      value: seconds,
      label: `${seconds} s`,
    })),
  },
];
