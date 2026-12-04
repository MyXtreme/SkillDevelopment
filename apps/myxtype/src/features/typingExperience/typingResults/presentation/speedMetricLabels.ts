import {
  SPEED_METRICS,
  type AccuracyMode,
  type SpeedMetricDef,
  type SpeedMetricId,
  type SpeedScope,
  type SpeedUnit,
} from "@myx/typing-core";

export type SpeedMetricGroup = "primary" | "granular" | "momentary";

export interface SpeedMetricDisplay {
  group: SpeedMetricGroup;
  label: string;
}

/** How each speed metric is named and grouped in the UI. */
export const SPEED_METRIC_DISPLAY: Record<SpeedMetricId, SpeedMetricDisplay> = {
  wpm: { group: "primary", label: "WPM" },
  strictWpm: { group: "primary", label: "Strict WPM" },
  realWpm: { group: "primary", label: "Real WPM" },
  strictRealWpm: { group: "primary", label: "Strict real WPM" },
  rawWpm: { group: "primary", label: "Raw WPM" },
  realRawWpm: { group: "primary", label: "Real raw WPM" },
  cpm: { group: "granular", label: "CPM" },
  strictCpm: { group: "granular", label: "Strict CPM" },
  rawCpm: { group: "granular", label: "Raw CPM" },
  kpm: { group: "granular", label: "KPM" },
  rollingWpm: { group: "momentary", label: "Rolling WPM" },
  rollingRawWpm: { group: "momentary", label: "Rolling raw WPM" },
  burstWpm: { group: "momentary", label: "Burst WPM" },
};

const UNIT_ABBR: Record<SpeedUnit, string> = {
  standardWord: "wpm",
  realWord: "wpm",
  character: "cpm",
  keystroke: "kpm",
};
const SCOPE_WORD: Record<SpeedScope, string | null> = {
  cumulative: null,
  rolling: "rolling",
  peak: "burst",
};
const ACCURACY_WORD: Record<AccuracyMode, string | null> = {
  raw: "raw",
  standard: null,
  strict: "strict",
};

/** Compact lowercase label for tight spots like the legend: the unit first,
    then what sets it apart, e.g. "wpm", "wpm real raw", "cpm strict". */
export function speedMetricShortLabel(id: SpeedMetricId): string {
  const def: SpeedMetricDef = SPEED_METRICS[id];
  // KPM is raw by definition, so saying so adds nothing.
  const accuracy =
    def.unit === "keystroke" ? null : ACCURACY_WORD[def.accuracy];
  return [
    UNIT_ABBR[def.unit],
    SCOPE_WORD[def.scope],
    def.unit === "realWord" ? "real" : null,
    accuracy,
  ]
    .filter(Boolean)
    .join(" ");
}
