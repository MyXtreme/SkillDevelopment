import { useListbox } from "@myx/hooks";
import type { SpeedMetricId } from "@myx/typing-core";
import {
  SPEED_METRIC_DISPLAY,
  speedMetricShortLabel,
} from "../../presentation/speedMetricLabels";
import { buildLegendOptions, REMOVE_LINE } from "./legendOptions";

export interface LegendSelectOptions {
  /** null: the trailing "add a line" control. */
  value: SpeedMetricId | null;
  /** Ids plotted in the other slots. */
  taken: readonly SpeedMetricId[];
  canRemove: boolean;
  onSelect: (id: SpeedMetricId) => void;
  onRemove?: () => void;
}

/** A legend entry as a metric picker: its options, labels and listbox. */
export function useLegendSelect({
  value,
  taken,
  canRemove,
  onSelect,
  onRemove,
}: LegendSelectOptions) {
  const { groups, remove, options } = buildLegendOptions(value, taken, canRemove);
  const listbox = useListbox({
    options,
    selectedIndex: options.findIndex((option) => option.value === value),
    onChoose: (option) => {
      if (option.value === REMOVE_LINE) onRemove?.();
      else if (option.value !== value) onSelect(option.value);
    },
  });

  const label = value ? SPEED_METRIC_DISPLAY[value].label : "Add line";
  return {
    ...listbox,
    groups,
    remove,
    isAdd: value === null,
    shortLabel: value ? speedMetricShortLabel(value) : null,
    triggerLabel: value ? `Line: ${label}. Change metric` : "Add a line",
    listLabel: value ? `Metric for ${label}` : "Metric to add",
    isSelected: (optionValue: string) => optionValue === value,
  };
}
