import { useMemo } from "react";
import { useModalDialog } from "@myx/hooks";
import type { TypingAnalysis } from "@myx/typing-core";
import { formatMetricGroups } from "./metricGroups";

/** The sheet's native dialog wiring and its numbers, formatted once. */
export function useMetricsSheet(
  results: TypingAnalysis,
  open: boolean,
  onClose: () => void,
) {
  const dialog = useModalDialog(open, onClose);
  const groups = useMemo(() => formatMetricGroups(results), [results]);
  return { dialog, groups };
}
