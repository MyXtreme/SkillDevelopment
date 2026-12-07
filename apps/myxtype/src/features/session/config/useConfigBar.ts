import { useRef, useState, type KeyboardEvent } from "react";
import type { TypingActivity } from "@myx/typing-core";
import { useDismiss } from "@myx/hooks";
import { selectIsImmersive } from "@myx/shell";
import {
  ACTIVITY_CHOICES,
  DIFFICULTY_LABELS,
  activityDefinition,
  activityLabel,
  type DifficultyKey,
} from "../../activities/activities";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import {
  difficultyChanged,
  durationChosen,
  selectTypingConfig,
  wordRangeChosen,
} from "../preferences/typingPrefsSlice";
import { activityChanged, selectActivity } from "../state/sessionSlice";

/** The settings that open a row of choices beside their button. */
export type ConfigPanel = "activity" | "time" | "words";

export interface ConfigChoice<K extends string | number = string | number> {
  key: K;
  label: string;
  current: boolean;
  onSelect: () => void;
}

export interface ConfigTrigger<K extends string | number = string | number> {
  /** This is the one in effect (the activity, or the way the test ends). */
  chosen: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  choices: ConfigChoice<K>[];
}

export interface ConfigModifier {
  key: DifficultyKey;
  label: string;
  on: boolean;
  onToggle: () => void;
}

/**
 * The test settings bar, read like a sentence: the activity, how the test
 * ends (time or words), and the text modifiers. Activity, time and words
 * open their choices on click, one at a time; modifiers toggle in place.
 */
export function useConfigBar() {
  const dispatch = useAppDispatch();
  const immersive = useAppSelector(selectIsImmersive);
  const config = useAppSelector(selectTypingConfig);
  const activityId = useAppSelector(selectActivity);
  const activity = activityDefinition(activityId);

  const [openPanel, setOpenPanel] = useState<ConfigPanel | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = () => setOpenPanel(null);

  // Typing hides the bar; it comes back closed.
  const [wasImmersive, setWasImmersive] = useState(immersive);
  if (immersive !== wasImmersive) {
    setWasImmersive(immersive);
    if (immersive) setOpenPanel(null);
  }

  useDismiss(rootRef, openPanel !== null, close);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && openPanel !== null) {
      event.stopPropagation();
      close();
    }
  };

  /** `onOpen` runs as the panel opens (not as it closes). */
  const panel = (id: ConfigPanel, onOpen?: () => void) => ({
    open: openPanel === id,
    onToggle: () => {
      if (openPanel !== id) onOpen?.();
      setOpenPanel(openPanel === id ? null : id);
    },
    onClose: close,
  });

  const timed = config.completeOn === "timeEnd";

  const activityTrigger: ConfigTrigger<TypingActivity> & {
    id: TypingActivity;
    label: string;
  } = {
    id: activityId,
    label: activityLabel(activityId),
    chosen: true,
    ...panel("activity"),
    choices: ACTIVITY_CHOICES.map(({ id, label }) => ({
      key: id,
      label,
      current: id === activityId,
      onSelect: () => dispatch(activityChanged(id)),
    })),
  };

  const time: ConfigTrigger<number> & { value: number } = {
    value: config.duration,
    chosen: timed,
    // Clicking Time switches the test to timed right away, with the saved
    // (or default) duration; the choices are there to change it.
    ...panel("time", () => {
      if (!timed) dispatch(durationChosen(config.duration));
    }),
    choices: activity.durations.map((seconds) => ({
      key: seconds,
      label: String(seconds),
      current: timed && config.duration === seconds,
      onSelect: () => dispatch(durationChosen(seconds)),
    })),
  };

  const words: ConfigTrigger<number> & { value: number } = {
    value: config.wordRange,
    chosen: !timed,
    ...panel("words", () => {
      if (timed) dispatch(wordRangeChosen(config.wordRange));
    }),
    choices: activity.wordRanges.map((count) => ({
      key: count,
      label: String(count),
      current: !timed && config.wordRange === count,
      onSelect: () => dispatch(wordRangeChosen(count)),
    })),
  };

  const modifiers: ConfigModifier[] = activity.difficulty.map((key) => ({
    key,
    label: DIFFICULTY_LABELS[key],
    on: config.difficulty[key],
    onToggle: () =>
      dispatch(
        difficultyChanged({
          ...config.difficulty,
          [key]: !config.difficulty[key],
        }),
      ),
  }));

  return {
    immersive,
    rootProps: { ref: rootRef, onKeyDown },
    activity: activityTrigger,
    time,
    words,
    modifiers,
  };
}
