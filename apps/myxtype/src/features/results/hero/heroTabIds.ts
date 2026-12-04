import type { ResultView } from "../state/resultViewSlice";

/** Shared by the hero tabs and the canvas panel they control. */
export const CANVAS_PANEL_ID = "rc-canvas";

export const HERO_TAB_IDS: Record<ResultView, string> = {
  graph: "rc-tab-speed",
  inspect: "rc-tab-accuracy",
};
