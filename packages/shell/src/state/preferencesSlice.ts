import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const THEMES = ["iron-gall-old", "iron-gall", "type-writer", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/** Small user preferences every MyX app shares; persisted. */
export interface PreferencesState {
  theme: Theme;
}

export const DEFAULT_PREFERENCES: PreferencesState = { theme: "iron-gall-old" };

export const preferencesSlice = createSlice({
  name: "shell/preferences",
  initialState: DEFAULT_PREFERENCES,
  reducers: {
    themeChanged(state, action: PayloadAction<Theme>) {
      state.theme = action.payload;
    },
  },
});

export const { themeChanged } = preferencesSlice.actions;

/** Accepts only what this version understands; anything else is default. */
export function sanitizePreferences(saved: unknown): PreferencesState {
  const theme = (saved as Partial<PreferencesState> | null)?.theme;
  return {
    theme: THEMES.includes(theme as Theme)
      ? (theme as Theme)
      : DEFAULT_PREFERENCES.theme,
  };
}
