import { PERFORMANCE_THRESHOLDS } from "../defaults";
import { COMMON_WORDS } from "./corpus/commonWordsEng";
import { DIGITS_LIST, PUNCTUATION_STD_LIST } from "./corpus/nonText";

export interface TextOptions {
  numbers: boolean;
  punctuation: boolean;
  uppercase: boolean;
  /** Exact word count (text-end tests); otherwise a buffer-sized chunk. */
  wordCount?: number | null;
  /** Injectable for tests and seeded content. */
  random?: () => number;
}

const NUMBER_CHANCE = 0.3;
const PUNCTUATION_CHANCE = 0.1;
const UPPERCASE_CHANCE = 0.4;

const pick = <T>(items: readonly T[], random: () => number): T =>
  items[Math.floor(random() * items.length)];

/** Random practice text from the common-words corpus. */
export function generateText({
  numbers,
  punctuation,
  uppercase,
  wordCount = null,
  random = Math.random,
}: TextOptions): string {
  const length =
    wordCount && wordCount > 0
      ? wordCount
      : PERFORMANCE_THRESHOLDS.INIT_RENDER_TEXT_LENGTH;

  let text = "";
  for (let i = 0; i < length; i++) {
    const chooseNumber = random() < NUMBER_CHANCE;
    const usePunctuation = random() < PUNCTUATION_CHANCE;
    const useUppercase = random() < UPPERCASE_CHANCE;

    if (numbers && chooseNumber) {
      text += pick(DIGITS_LIST, random);
    } else {
      const word = pick(COMMON_WORDS, random);
      text +=
        uppercase && useUppercase
          ? word.charAt(0).toUpperCase() + word.slice(1)
          : word;
    }
    if (punctuation) {
      const mark = pick(PUNCTUATION_STD_LIST, random);
      if (usePunctuation) text += mark;
    }
    if (wordCount && i + 1 === wordCount) continue;
    text += " ";
  }
  return text;
}
