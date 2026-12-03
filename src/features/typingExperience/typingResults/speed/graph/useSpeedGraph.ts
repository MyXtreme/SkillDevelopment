import { useId, useMemo } from "react";
import type { SpeedPoint } from "../speedAnalyzer";
import { type SpeedMetricId } from "../speedMetrics";
import { buildSpeedGraphModel } from "./speedGraphModel";
import type { TimelineSlice } from "../../timeline/timelineIndex";
import { useElementSize } from "../../../../../hooks/resizeManager/useElementSize";

/** State and measuring for the graph; every decision lives in the model. */
export function useSpeedGraph<K extends SpeedMetricId>(
  series: readonly SpeedPoint<K>[],
  visible: readonly K[],
  slices?: readonly TimelineSlice[],
) {
  // useId contains colons, which are awkward inside url(#...).
  const gradientId = `speed-fill-${useId().replace(/:/g, "")}`;
  const { ref: plotRef, size: plotSize } = useElementSize<HTMLDivElement>();

  const model = useMemo(
    () => buildSpeedGraphModel({ series, visible, plotSize, slices }),
    [series, visible, plotSize, slices],
  );

  return { model, plotRef, plotSize, gradientId };
}
