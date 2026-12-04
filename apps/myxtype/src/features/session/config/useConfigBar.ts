import { useState } from "react";
import { selectIsImmersive } from "@myx/shell";
import { activityDefinition } from "../../activities/activities";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import {
  difficultyChanged,
  durationChosen,
  selectTypingConfig,
  wordRangeChosen,
} from "../preferences/typingPrefsSlice";
import { selectActivity } from "../state/sessionSlice";

export type ConfigPanel = "duration" | "wordRange" | "difficulty";

export interface ConfigChoice {
  key: string;
  label: string;
  active: boolean;
  onSelect: () => void;
}

const PANELS: readonly { id: ConfigPanel; label: string }[] = [
  { id: "duration", label: "Duration" },
  { id: "wordRange", label: "Words" },
  { id: "difficulty", label: "Difficulty" },
];

/**
 * The test settings bar: which panel is open and its choices, built from the
 * current activity's definition.
 */
export function useConfigBar() {
  const dispatch = useAppDispatch();
  const immersive = useAppSelector(selectIsImmersive);
  const config = useAppSelector(selectTypingConfig);
  const activity = activityDefinition(useAppSelector(selectActivity));
  const [openPanel, setOpenPanel] = useState<ConfigPanel | null>(null);

  const tabs = PANELS.map(({ id, label }) => ({
    id,
    label,
    active: openPanel === id,
    onSelect: () => setOpenPanel(id),
  }));

  const choicesFor = (panel: ConfigPanel): ConfigChoice[] => {
    switch (panel) {
      case "duration":
        return activity.durations.map((seconds) => ({
          key: String(seconds),
          label: String(seconds),
          active: config.duration === seconds,
          onSelect: () => dispatch(durationChosen(seconds)),
        }));
      case "wordRange":
        return activity.wordRanges.map((words) => ({
          key: String(words),
          label: String(words),
          active: config.wordRange === words,
          onSelect: () => dispatch(wordRangeChosen(words)),
        }));
      case "difficulty":
        return activity.difficulty.map((key) => ({
          key,
          label: key,
          active: config.difficulty[key],
          onSelect: () =>
            dispatch(
              difficultyChanged({
                ...config.difficulty,
                [key]: !config.difficulty[key],
              }),
            ),
        }));
    }
  };

  return {
    immersive,
    tabs,
    choices: openPanel === null ? null : choicesFor(openPanel),
  };
}
