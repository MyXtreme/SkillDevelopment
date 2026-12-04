import { createSelector } from "@reduxjs/toolkit";
import { analyzeSession, validateSession } from "@myx/typing-core";
import type { RootState } from "../../../store/store";
import {
  selectSession,
  selectStatus,
} from "../../session/state/sessionSlice";
import { selectResultsConfig } from "../../session/preferences/typingPrefsSlice";

/**
 * The finished run, validated and analysed. Memoised: recomputed only when
 * the session, its status or the results preferences change.
 */
export const selectSessionResults = createSelector(
  [selectSession, selectStatus, selectResultsConfig],
  (session, status, config) => {
    const check = validateSession(session, status);
    if (!check.valid) {
      return {
        status:
          check.problem === "not-finished"
            ? ("idle" as const)
            : ("invalid" as const),
        results: null,
        error: check.error,
      };
    }
    return {
      status: "ready" as const,
      results: analyzeSession(check.session, config),
      error: null,
    };
  },
);

export const selectResultView = (state: RootState) => state.resultView;
