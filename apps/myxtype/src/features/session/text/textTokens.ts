import { alignWords, type AlignedCaret } from "@myx/typing-core";

/** CSS module class for each character of the live test. */
export type CharClassKey =
  | "correctChar"
  | "incorrectChar"
  | "missedChar"
  | "extraChar"
  | "idleChar";

export type TextToken =
  /** A character of the text, at its text index. */
  | { kind: "text"; index: number; char: string; classNameKey: CharClassKey }
  /** A letter typed past its word's end, drawn after the word. */
  | { kind: "extra"; key: string; char: string; classNameKey: "extraChar" };

export interface TextTokens {
  tokens: TextToken[];
  caret: AlignedCaret;
}

/** The live text, word by word: extras after their word, misses marked. */
export function generateTextTokens(text: string, typed: string): TextTokens {
  const { chars, caret } = alignWords(text, typed);
  const tokens: TextToken[] = [];

  chars.forEach((char, index) => {
    const classNameKey: CharClassKey = char.missed
      ? "missedChar"
      : char.typed === null
        ? "idleChar"
        : char.typed === char.expected
          ? "correctChar"
          : "incorrectChar";
    tokens.push({ kind: "text", index, char: char.expected, classNameKey });
    [...char.extras].forEach((extra, n) => {
      tokens.push({
        kind: "extra",
        key: `${index}+${n}`,
        char: extra,
        classNameKey: "extraChar",
      });
    });
  });

  return { tokens, caret };
}
