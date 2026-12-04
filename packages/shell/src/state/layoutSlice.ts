import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** "focused": the user is working; the chrome fades out. */
export type LayoutMode = "normal" | "focused";

export interface LayoutState {
  mode: LayoutMode;
}

const initialState: LayoutState = { mode: "normal" };

export const layoutSlice = createSlice({
  name: "shell/layout",
  initialState,
  reducers: {
    layoutModeChanged(state, action: PayloadAction<LayoutMode>) {
      state.mode = action.payload;
    },
  },
});

export const { layoutModeChanged } = layoutSlice.actions;
