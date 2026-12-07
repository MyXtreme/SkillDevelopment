import { Fragment, memo } from "react";
import clsx from "clsx";
import { MISTAKE_META } from "../../presentation/mistakeMeta";
import { cssVar } from "../../presentation/cssVar";
import {
  isMarked,
  type CharMark,
  type PassageChar,
  type PassageWord,
} from "../../passageModel";
import styles from "./inspection-view.module.css";

/** Class and color for a character's mark. */
function charProps(char: PassageChar) {
  return markProps(char.mark);
}

function markProps(mark: CharMark) {
  if (mark.kind === "correct") return { className: styles.correct };
  if (mark.kind === "untyped") return { className: styles.untyped };
  return {
    className: clsx(
      styles.marked,
      mark.kind === "corrected" ? styles.corrected : styles.uncorrected,
    ),
    style: cssVar("--c", MISTAKE_META[mark.type].colorVar),
  };
}

/** Line breaks and tabs printed visibly in the passage. */
const glyph = (character: string) =>
  character === "\n" ? "↵\n" : character === "\t" ? "→" : character;

interface PassageTextProps {
  words: readonly PassageWord[];
  /** Replay caret position, null when not replaying. */
  caretIndex: number | null;
  /** The one marked character in the tab order (roving focus). */
  focusIndex: number | null;
}

/**
 * The typed passage. Words are inline blocks holding their trailing space,
 * so the browser wraps exactly where the minimap model does. Mistakes are
 * solid underlines in their type's color; the text stays in ink.
 */
export const PassageText = memo(function PassageText({
  words,
  caretIndex,
  focusIndex,
}: PassageTextProps) {
  const textEnd = words.length ? words[words.length - 1].charEnd : 0;

  return (
    <>
      {words.map((word) => (
        <span key={word.charStart} className={styles.word} data-word>
          {word.chars.map((char) => {
            const props = charProps(char);
            const marked = isMarked(char.mark);
            const caret = caretIndex === char.index;
            return (
              <Fragment key={char.index}>
                <span
                  data-index={char.index}
                  data-mark={marked || undefined}
                  data-caret={caret || undefined}
                  tabIndex={marked ? (focusIndex === char.index ? 0 : -1) : undefined}
                  className={clsx(props.className, caret && styles.caret)}
                  style={props.style}
                >
                  {glyph(char.shown)}
                </span>
                {char.extras && char.extrasMark && (
                  // Letters typed past the word's end: same tooltip as the
                  // letter they follow; the letter holds the focus stop.
                  <span
                    data-index={char.index}
                    data-mark
                    data-extra
                    tabIndex={
                      !marked && focusIndex === char.index ? 0 : -1
                    }
                    {...markProps(char.extrasMark)}
                  >
                    {char.extras}
                  </span>
                )}
              </Fragment>
            );
          })}
        </span>
      ))}
      {caretIndex !== null && caretIndex >= textEnd && (
        <span className={clsx(styles.word, styles.caret)} data-caret>
          {" "}
        </span>
      )}
    </>
  );
});
