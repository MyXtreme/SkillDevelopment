import { describe, expect, it } from "vitest";
import { routeKey, type KeyContext } from "./routeKey";

const press = (key: string, mods: Partial<Record<"ctrlKey" | "altKey" | "metaKey", boolean>> = {}) => ({
  key,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  ...mods,
});
const running: KeyContext = {
  status: "running",
  recording: true,
  elapsedMs: 1000,
  config: { completeOn: "timeEnd", duration: 30 },
};

describe("routeKey", () => {
  it("ignores everything once finished", () => {
    expect(routeKey(press("a"), { ...running, status: "finished" })).toBe("ignore");
  });
  it("counts shortcuts and named keys as other keys", () => {
    expect(routeKey(press("a", { ctrlKey: true }), running)).toBe("otherKey");
    expect(routeKey(press("ArrowLeft"), running)).toBe("otherKey");
    expect(routeKey(press("Tab"), running)).toBe("otherKey");
  });
  it("accepts single characters, including astral ones", () => {
    expect(routeKey(press("a"), running)).toBe("insert");
    expect(routeKey(press("😀"), running)).toBe("insert");
    expect(routeKey(press("Backspace"), running)).toBe("delete");
  });
  it("reports a timed run past its duration", () => {
    expect(routeKey(press("a"), { ...running, elapsedMs: 30000 })).toBe("timeUp");
    expect(
      routeKey(press("a"), {
        ...running,
        elapsedMs: 30000,
        config: { completeOn: "textEnd", duration: 30 },
      }),
    ).toBe("insert");
  });
});
