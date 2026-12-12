import { useDispatch, useSelector } from "react-redux";
import type { SelectGroup } from "@myx/ui";
import { THEMES, themeChanged, type Theme } from "../state/preferencesSlice";
import { selectTheme } from "../state/shellReducer";

const THEME_LABELS: Record<Theme, string> = {
  "iron-gall-old": "Iron gall, old paper",
  "iron-gall": "Iron gall",
  "type-writer": "Typewriter",
  dark: "Dark",
};

const THEME_GROUPS: readonly SelectGroup<Theme>[] = [
  { options: THEMES.map((id) => ({ value: id, label: THEME_LABELS[id] })) },
];

/** Settings every MyX app shares; they change shell state only. */
export function useGeneralSettings() {
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme);
  return {
    theme: {
      value: theme,
      groups: THEME_GROUPS,
      onChange: (next: Theme) => dispatch(themeChanged(next)),
    },
  };
}
