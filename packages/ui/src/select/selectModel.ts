export type SelectValue = string | number;

export interface SelectOption<T extends SelectValue> {
  value: T;
  label: string;
  disabled?: boolean;
}

/** A run of options; the label (if any) heads it in the list. */
export interface SelectGroup<T extends SelectValue> {
  label?: string;
  options: readonly SelectOption<T>[];
}

export interface IndexedOption<T extends SelectValue> extends SelectOption<T> {
  /** Position in the flat list the listbox moves through. */
  index: number;
}

export interface IndexedGroup<T extends SelectValue> {
  key: string;
  label?: string;
  options: IndexedOption<T>[];
}

/** Numbers every option across its groups, in reading order. */
export function indexSelectGroups<T extends SelectValue>(
  groups: readonly SelectGroup<T>[],
): { groups: IndexedGroup<T>[]; options: IndexedOption<T>[] } {
  const options: IndexedOption<T>[] = [];
  const indexed = groups.map((group, groupIndex) => ({
    key: `group-${groupIndex}`,
    label: group.label,
    options: group.options.map((option) => {
      const entry = { ...option, index: options.length };
      options.push(entry);
      return entry;
    }),
  }));
  return { groups: indexed, options };
}
