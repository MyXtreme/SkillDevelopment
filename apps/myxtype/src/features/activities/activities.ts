import type { TypingActivity, TypingConfiguration } from "@myx/typing-core";

export type DifficultyKey = keyof TypingConfiguration["difficulty"];

/**
 * An activity is why the user types (measure, practice, compete, explore);
 * its definition says which configurations it offers.
 */
export interface ActivityDefinition {
  id: TypingActivity;
  label: string;
  durations: readonly number[];
  wordRanges: readonly number[];
  difficulty: readonly DifficultyKey[];
}

export const MEASURE: ActivityDefinition = {
  id: "measure",
  label: "Measure",
  durations: [15, 30, 60],
  wordRanges: [25, 50, 100],
  difficulty: ["punctuation", "numbers", "uppercase"],
};

/** Practice, compete and explore join here as they are built. */
const ACTIVITIES: Partial<Record<TypingActivity, ActivityDefinition>> = {
  measure: MEASURE,
};

export const activityDefinition = (id: TypingActivity): ActivityDefinition =>
  ACTIVITIES[id] ?? MEASURE;

/** Every activity the user can switch to, in picker order. */
export const ACTIVITY_CHOICES: readonly { id: TypingActivity; label: string }[] =
  [
    { id: "measure", label: "Measure" },
    { id: "practice", label: "Practice" },
    { id: "compete", label: "Race" },
    { id: "explore", label: "Explore" },
  ];

export const activityLabel = (id: TypingActivity): string =>
  ACTIVITY_CHOICES.find((choice) => choice.id === id)?.label ?? id;

export const DIFFICULTY_LABELS: Record<DifficultyKey, string> = {
  punctuation: "Punctuation",
  numbers: "Numbers",
  uppercase: "Uppercase",
};
