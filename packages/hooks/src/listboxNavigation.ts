export interface ListboxItem {
  disabled?: boolean;
}

/** The first option that can be chosen, -1 if none. */
export const firstEnabledIndex = (options: readonly ListboxItem[]) =>
  options.findIndex((option) => !option.disabled);

/**
 * One step from `from`, wrapping around and skipping disabled options.
 * Stays put when nothing else can be chosen.
 */
export function nextEnabledIndex(
  options: readonly ListboxItem[],
  from: number,
  step: 1 | -1,
): number {
  let next = from;
  for (let i = 0; i < options.length; i++) {
    next = (next + step + options.length) % options.length;
    if (!options[next].disabled) break;
  }
  return next;
}
