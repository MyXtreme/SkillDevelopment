/**
 * Binary search over a list sorted ascending by `key`: the index of the first
 * item whose key is greater than `value`. Equals the number of items with a
 * key at or before `value`.
 */
export function bisectRight<T>(
  items: ArrayLike<T>,
  value: number,
  key: (item: T) => number,
): number {
  let low = 0;
  let high = items.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (key(items[mid]) <= value) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** Index of the last item with a key at or before `value`; -1 if none. */
export function lastIndexAtOrBefore<T>(
  items: ArrayLike<T>,
  value: number,
  key: (item: T) => number,
): number {
  return bisectRight(items, value, key) - 1;
}

export const identity = (value: number) => value;
