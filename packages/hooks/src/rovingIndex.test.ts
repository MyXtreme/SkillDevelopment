import { describe, expect, it } from "vitest";
import { rovingIndex } from "./rovingIndex";

describe("rovingIndex", () => {
  it("moves and wraps horizontally", () => {
    expect(rovingIndex("ArrowRight", 0, 3)).toBe(1);
    expect(rovingIndex("ArrowRight", 2, 3)).toBe(0);
    expect(rovingIndex("ArrowLeft", 0, 3)).toBe(2);
    expect(rovingIndex("Home", 2, 3)).toBe(0);
    expect(rovingIndex("End", 0, 3)).toBe(2);
    expect(rovingIndex("ArrowDown", 0, 3)).toBeNull();
  });
  it("clamps without wrap", () => {
    expect(rovingIndex("ArrowDown", 2, 3, { orientation: "vertical", wrap: false })).toBe(2);
    expect(rovingIndex("ArrowUp", 0, 3, { orientation: "vertical", wrap: false })).toBe(0);
  });
  it("ignores other keys and empty rows", () => {
    expect(rovingIndex("a", 0, 3)).toBeNull();
    expect(rovingIndex("ArrowRight", 0, 0)).toBeNull();
  });
});
