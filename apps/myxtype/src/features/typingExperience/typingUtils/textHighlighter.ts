/** CSS module class for each character of the live test. */
export type CharClassKey = "correctChar" | "incorrectChar" | "idleChar";

interface TokenConfig {
  char: string;
  classNameKey: CharClassKey;
  isCaretBefore: boolean;
}

export function generateTextTokens(
  currentText: string,
  typedText: string,
): TokenConfig[] {
  const expectedChars: string[] = currentText.split("");
  const charsTyped: number = typedText.length;

  return expectedChars.map((char, index) => {
    let classNameKey: CharClassKey = "idleChar";

    if (index < charsTyped) {
      classNameKey =
        char === typedText[index] ? "correctChar" : "incorrectChar";
    }

    return {
      char,
      classNameKey,
      isCaretBefore: index === charsTyped,
    };
  });
}
