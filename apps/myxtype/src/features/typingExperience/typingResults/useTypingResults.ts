import { useMemo } from "react";
import { useTypingContext } from "../context/TypingContext";
import { analyzeSession, analyzeMetrics } from "./analyzer";
import { validateTypingSession } from "./validateTypingSession";

export function useTypingSessionResults() {
  const { typingState } = useTypingContext();
  const { session, status, resultConfig } = typingState;

  const check = useMemo(
    () => validateTypingSession(session, status),
    [session, status],
  );

  const results = useMemo(
    () => (check.valid ? analyzeSession(check.session, resultConfig) : null),
    [check, resultConfig],
  );

  const metrics = useMemo(
    () => (results ? analyzeMetrics(results) : null),
    [results],
  );
  return {
    status: check.valid
      ? ("ready" as const)
      : check.problem === "not-finished"
        ? ("idle" as const)
        : ("invalid" as const),
    results,
    metrics,
    error: check.valid ? null : check.error,
    message: check.valid ? check.message : null,
  };
}
