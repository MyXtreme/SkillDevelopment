import { combineReducers } from "@reduxjs/toolkit";
import { layoutSlice } from "./layoutSlice";
import { preferencesSlice } from "./preferencesSlice";
import { settingsSlice } from "./settingsSlice";

export const shellReducer = combineReducers({
  layout: layoutSlice.reducer,
  preferences: preferencesSlice.reducer,
  settings: settingsSlice.reducer,
});

export type ShellState = ReturnType<typeof shellReducer>;

/** Every MyX store mounts the shell under this key. */
export interface ShellRootState {
  shell: ShellState;
}

export const selectLayoutMode = (state: ShellRootState) =>
  state.shell.layout.mode;
export const selectIsImmersive = (state: ShellRootState) =>
  state.shell.layout.mode === "focused";
export const selectTheme = (state: ShellRootState) =>
  state.shell.preferences.theme;
export const selectSettingsOpen = (state: ShellRootState) =>
  state.shell.settings.open;
