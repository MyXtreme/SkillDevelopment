export interface Moments {
  count: number;
  mean: number;
  /** Population variance, never negative. */
  variance: number;
}

/** Mean and population variance in one pass (sum and sum of squares). */
export function moments(values: Iterable<number>): Moments {
  let count = 0;
  let sum = 0;
  let sumSquares = 0;
  for (const value of values) {
    count++;
    sum += value;
    sumSquares += value * value;
  }
  if (count === 0) return { count, mean: 0, variance: 0 };
  const mean = sum / count;
  return {
    count,
    mean,
    variance: Math.max(0, sumSquares / count - mean * mean),
  };
}
