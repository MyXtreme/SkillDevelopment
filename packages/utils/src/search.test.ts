import { describe, expect, it } from "vitest";
import { bisectRight, identity, lastIndexAtOrBefore } from "./search";
import { moments } from "./stats";

describe("bisectRight", () => {
  const xs = [1, 3, 3, 5];
  it.each([
    [0, 0],
    [1, 1],
    [2, 1],
    [3, 3],
    [5, 4],
    [9, 4],
  ])("value %d → %d", (value, expected) => {
    expect(bisectRight(xs, value, identity)).toBe(expected);
    expect(lastIndexAtOrBefore(xs, value, identity)).toBe(expected - 1);
  });

  it("uses the key", () => {
    const items = [{ t: 10 }, { t: 20 }];
    expect(bisectRight(items, 15, (item) => item.t)).toBe(1);
  });
});

describe("moments", () => {
  it("empty input", () => {
    expect(moments([])).toEqual({ count: 0, mean: 0, variance: 0 });
  });
  it("population variance", () => {
    expect(moments([2, 4, 4, 4, 5, 5, 7, 9])).toEqual({
      count: 8,
      mean: 5,
      variance: 4,
    });
  });
});
