import { createSlice } from "@reduxjs/toolkit";

/** The shared settings overlay; UI state only, never persisted. */
export interface SettingsState {
  open: boolean;
}

export const DEFAULT_SETTINGS_STATE: SettingsState = { open: false };

export const settingsSlice = createSlice({
  name: "shell/settings",
  initialState: DEFAULT_SETTINGS_STATE,
  reducers: {
    settingsOpened(state) {
      state.open = true;
    },
    settingsClosed(state) {
      state.open = false;
    },
  },
});

export const { settingsOpened, settingsClosed } = settingsSlice.actions;
