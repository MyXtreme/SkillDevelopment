import { useCallback, useId, useMemo, useState } from "react";
import type { SpeedPoint } from "../speedAnalyzer";
import {
  DEFAULT_SPEED_METRICS_CONFIG,
  type SpeedMetricId,
} from "../speedMetrics";
import {
  buildSpeedGraphModel,
  normalizeSelection,
  toggleSelection,
} from "./speedGraphModel";
import { useElementSize } from "../../../../../hooks/resizeManager/useElementSize";

/** State and measuring for the graph; every decision lives in the model. */
export function useSpeedGraph(
  series: readonly SpeedPoint[],
  defaultMetrics: readonly SpeedMetricId[] = DEFAULT_SPEED_METRICS_CONFIG.visible,
) {
  // useId contains colons, which are awkward inside url(#...).
  const gradientId = `speed-fill-${useId().replace(/:/g, "")}`;
  const { ref: plotRef, size: plotSize } = useElementSize<HTMLDivElement>();
  const [selection, setSelection] = useState(() =>
    normalizeSelection(defaultMetrics),
  );

  const toggle = useCallback(
    (id: SpeedMetricId) =>
      setSelection((current) => toggleSelection(current, id)),
    [],
  );

  const model = useMemo(
    () => buildSpeedGraphModel({ series, selection, plotSize }),
    [series, selection, plotSize],
  );

  return { model, plotRef, plotSize, gradientId, toggle };
}
