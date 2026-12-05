import { describe, expect, it } from "vitest";
import { MAX_EXTRAS_PER_WORD, completesText, resolveWordKey } from "./wordInput";

const TEXT = "the quick fox";

describe("resolveWordKey", () => {
  it("compares a letter inside the word with the expected one", () => {
    expect(resolveWordKey(TEXT, "th", "x")).toEqual({
      kind: "letter",
      textIndex: 2,
      expected: "e",
    });
  });

  it("turns letters past the word's end into extras, then blocks them", () => {
    expect(resolveWordKey(TEXT, "the", "e")).toEqual({
      kind: "extra",
      textIndex: 2,
      blocked: false,
    });
    const full = "the" + "x".repeat(MAX_EXTRAS_PER_WORD);
    expect(resolveWordKey(TEXT, full, "x")).toMatchObject({ blocked: true });
  });

  it("ignores a space before any letter of the word", () => {
    expect(resolveWordKey(TEXT, "", " ")).toMatchObject({ kind: "ignore" });
    expect(resolveWordKey(TEXT, "the ", " ")).toMatchObject({
      kind: "ignore",
      reason: "emptyWord",
    });
  });

  it("moves on mid-word, listing the letters it skips", () => {
    expect(resolveWordKey(TEXT, "the qu", " ")).toEqual({
      kind: "space",
      textIndex: 9,
      skipped: [
        { index: 6, expected: "i" },
        { index: 7, expected: "c" },
        { index: 8, expected: "k" },
      ],
      lastWord: false,
    });
    expect(resolveWordKey(TEXT, "the quick f", " ")).toMatchObject({
      lastWord: true,
    });
  });

  it("locks a correct word and reopens one with a mistake", () => {
    expect(resolveWordKey(TEXT, "the ", "Backspace")).toMatchObject({
      kind: "ignore",
      reason: "lockedWord",
    });
    for (const typed of ["thx ", "th ", "thee "]) {
      expect(resolveWordKey(TEXT, typed, "Backspace")).toMatchObject({
        kind: "delete",
        removed: "space",
      });
    }
  });

  it("deletes letters and extras inside the word", () => {
    expect(resolveWordKey(TEXT, "th", "Backspace")).toMatchObject({
      removed: "letter",
      textIndex: 1,
    });
    expect(resolveWordKey(TEXT, "thee", "Backspace")).toMatchObject({
      removed: "extra",
      textIndex: 2,
    });
    expect(resolveWordKey(TEXT, "", "Backspace")).toMatchObject({
      kind: "ignore",
    });
  });
});

describe("completesText", () => {
  it("ends once the last word reaches its length", () => {
    expect(completesText(TEXT, "the quick fo")).toBe(false);
    expect(completesText(TEXT, "the quick fox")).toBe(true);
    expect(completesText(TEXT, "the q fxx")).toBe(true);
  });
});
