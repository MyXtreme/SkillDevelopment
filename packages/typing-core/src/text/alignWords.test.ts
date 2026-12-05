import { describe, expect, it } from "vitest";
import { alignWords } from "./alignWords";

const TEXT = "the quick fox";
const shown = (typed: string) =>
  alignWords(TEXT, typed).chars.map((c) =>
    c.missed ? "_" : (c.typed ?? "."),
  ).join("");

describe("alignWords", () => {
  it("lines letters up inside the word being typed", () => {
    expect(shown("th")).toBe("th...........");
    expect(alignWords(TEXT, "th").caret).toEqual({
      textIndex: 2,
      extras: 0,
      wordIndex: 0,
    });
  });

  it("keeps extras on the word's last letter, caret after them", () => {
    const { chars, caret } = alignWords(TEXT, "thexx");
    expect(chars[2].extras).toBe("xx");
    expect(caret).toEqual({ textIndex: 3, extras: 2, wordIndex: 0 });
  });

  it("marks letters a space skipped as missed", () => {
    expect(shown("the qu ")).toBe("the qu___ ...");
    expect(alignWords(TEXT, "the qu ").caret.textIndex).toBe(10);
  });

  it("does not shift later words after extras or a skip", () => {
    expect(shown("thexx q f")).toBe("the q____ f..");
  });

  it("puts the caret at the end once the last word is full", () => {
    expect(alignWords(TEXT, "the quick fox").caret.textIndex).toBe(13);
  });
});
