import { useCallback, useId, useMemo, useState } from "react";
import type { SpeedPoint } from "../speedAnalyzer";
import { type SpeedMetricId } from "../speedMetrics";
import { buildSpeedGraphModel } from "./speedGraphModel";
import { useElementSize } from "../../../../../hooks/resizeManager/useElementSize";

/** State and measuring for the graph; every decision lives in the model. */
export function useSpeedGraph<K extends SpeedMetricId>(
  series: readonly SpeedPoint<K>[],
  visible: readonly K[],
) {
  // useId contains colons, which are awkward inside url(#...).
  const gradientId = `speed-fill-${useId().replace(/:/g, "")}`;
  const { ref: plotRef, size: plotSize } = useElementSize<HTMLDivElement>();

  const model = useMemo(
    () => buildSpeedGraphModel({ series, visible, plotSize }),
    [series, visible, plotSize],
  );

  return { model, plotRef, plotSize, gradientId };
}
