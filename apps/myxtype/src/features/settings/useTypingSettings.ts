import {
  DIFFICULTY_LABELS,
  activityDefinition,
  type DifficultyKey,
} from "../activities/activities";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  caretMotionChanged,
  difficultyChanged,
  durationChosen,
  fontSizeChanged,
  progressAppearanceChanged,
  selectResultsConfig,
  selectTypingAppearance,
  selectTypingConfig,
  speedWindowsChanged,
  startLineCueChanged,
  visibleLinesChanged,
  wordRangeChosen,
} from "../session/preferences/typingPrefsSlice";
import { activityChanged, selectActivity } from "../session/state/sessionSlice";
import {
  ACTIVITY_GROUPS,
  BURST_WINDOWS_SEC,
  CARET_MOTION_GROUPS,
  FONT_SIZE_GROUPS,
  PROGRESS_GROUPS,
  ROLLING_WINDOWS_SEC,
  VISIBLE_LINE_GROUPS,
  lengthChoice,
  lengthGroups,
  parseLengthChoice,
  progressAppearanceFor,
  progressChoice,
  secondsGroups,
} from "./typingSettingsOptions";

export interface TypingModifierSetting {
  key: DifficultyKey;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/**
 * MyXtype's sections of the settings overlay. They read and change the
 * typing slices only (typingPrefs, the session's activity), never another
 * app's or the shell's.
 */
export function useTypingSettings() {
  const dispatch = useAppDispatch();
  const appearance = useAppSelector(selectTypingAppearance);
  const config = useAppSelector(selectTypingConfig);
  const { windows } = useAppSelector(selectResultsConfig).speed;
  const activityId = useAppSelector(selectActivity);
  const activity = activityDefinition(activityId);

  const modifiers: TypingModifierSetting[] = activity.difficulty.map((key) => ({
    key,
    label: DIFFICULTY_LABELS[key],
    checked: config.difficulty[key],
    onChange: (checked) =>
      dispatch(difficultyChanged({ ...config.difficulty, [key]: checked })),
  }));

  return {
    text: {
      fontSize: {
        value: appearance.fontSize,
        groups: FONT_SIZE_GROUPS,
        onChange: (size: typeof appearance.fontSize) =>
          dispatch(fontSizeChanged(size)),
      },
      visibleLines: {
        value: appearance.visibleLines,
        groups: VISIBLE_LINE_GROUPS,
        onChange: (lines: typeof appearance.visibleLines) =>
          dispatch(visibleLinesChanged(lines)),
      },
      caretMotion: {
        value: appearance.caretMotion,
        groups: CARET_MOTION_GROUPS,
        onChange: (motion: typeof appearance.caretMotion) =>
          dispatch(caretMotionChanged(motion)),
      },
      startLineCue: {
        checked: appearance.startLineCue,
        onChange: (on: boolean) => dispatch(startLineCueChanged(on)),
      },
      progress: {
        value: progressChoice(appearance.progress),
        groups: PROGRESS_GROUPS,
        onChange: (choice: ReturnType<typeof progressChoice>) =>
          dispatch(
            progressAppearanceChanged(
              progressAppearanceFor(choice, appearance.progress),
            ),
          ),
      },
    },
    session: {
      activity: {
        value: activityId,
        groups: ACTIVITY_GROUPS,
        onChange: (id: typeof activityId) => dispatch(activityChanged(id)),
      },
      length: {
        value: lengthChoice(config),
        groups: lengthGroups(activity, config),
        onChange: (choice: ReturnType<typeof lengthChoice>) => {
          const { unit, amount } = parseLengthChoice(choice);
          dispatch(unit === "time" ? durationChosen(amount) : wordRangeChosen(amount));
        },
      },
      modifiers,
    },
    results: {
      rollingWindow: {
        value: windows.rollingWindowSec,
        groups: secondsGroups(ROLLING_WINDOWS_SEC, windows.rollingWindowSec),
        onChange: (seconds: number) =>
          dispatch(speedWindowsChanged({ rollingWindowSec: seconds })),
      },
      burstWindow: {
        value: windows.burstWindowSec,
        groups: secondsGroups(BURST_WINDOWS_SEC, windows.burstWindowSec),
        onChange: (seconds: number) =>
          dispatch(speedWindowsChanged({ burstWindowSec: seconds })),
      },
    },
  };
}
