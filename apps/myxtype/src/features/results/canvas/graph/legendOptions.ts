import { SPEED_METRIC_IDS, type SpeedMetricId } from "@myx/typing-core";
import {
  SPEED_METRIC_DISPLAY,
  type SpeedMetricGroup,
} from "../../presentation/speedMetricLabels";

export const REMOVE_LINE = "__remove__";
export type LegendValue = SpeedMetricId | typeof REMOVE_LINE;

export interface LegendOption {
  value: LegendValue;
  label: string;
  disabled: boolean;
  /** Position in the flat option list (the listbox's order). */
  index: number;
}

export interface LegendOptionGroup {
  group: SpeedMetricGroup;
  label: string;
  options: LegendOption[];
}

const GROUP_LABELS: Record<SpeedMetricGroup, string> = {
  primary: "Primary",
  granular: "Granular",
  momentary: "Momentary",
};
const GROUPS: SpeedMetricGroup[] = ["primary", "granular", "momentary"];

/**
 * The metrics a legend slot can switch to, grouped, with the ones plotted
 * in other slots disabled, plus "Remove line" when the slot may go.
 */
export function buildLegendOptions(
  value: SpeedMetricId | null,
  taken: readonly SpeedMetricId[],
  canRemove: boolean,
) {
  let index = 0;
  const groups: LegendOptionGroup[] = GROUPS.map((group) => ({
    group,
    label: GROUP_LABELS[group],
    options: SPEED_METRIC_IDS.filter(
      (id) => SPEED_METRIC_DISPLAY[id].group === group,
    ).map((id) => ({
      value: id,
      label: SPEED_METRIC_DISPLAY[id].label,
      disabled: taken.includes(id),
      index: index++,
    })),
  }));
  const remove: LegendOption | null =
    value !== null && canRemove
      ? { value: REMOVE_LINE, label: "Remove line", disabled: false, index: index++ }
      : null;
  const options = [...groups.flatMap((g) => g.options), ...(remove ? [remove] : [])];
  return { groups, remove, options };
}
