import { memo, type CSSProperties } from "react";
import clsx from "clsx";
import { MISTAKE_META } from "../../../accuracy/mistakeMeta";
import type { PassageChar, PassageWord } from "../../passageModel";
import styles from "./inspection-view.module.css";

const UNDERLINE_CLASS = {
  solid: styles.uSolid,
  dotted: styles.uDotted,
  dashed: styles.uDashed,
  double: styles.uDouble,
  wavy: styles.uWavy,
};

function charProps(char: PassageChar) {
  const { mark } = char;
  if (mark.kind === "correct") return { className: styles.correct };
  if (mark.kind === "untyped") return { className: styles.untyped };
  const meta = MISTAKE_META[mark.type];
  return {
    className: clsx(
      styles.marked,
      UNDERLINE_CLASS[meta.underline],
      mark.kind === "corrected" ? styles.corrected : styles.uncorrected,
    ),
    style: { "--c": meta.colorVar } as CSSProperties,
  };
}

const display = (character: string) =>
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
 * underlines in their type's color and style; the text stays in ink.
 */
export const PassageText = memo(function PassageText({
  words,
  caretIndex,
  focusIndex,
}: PassageTextProps) {
  const lastIndex = words.length
    ? words[words.length - 1].charEnd
    : 0;

  return (
    <>
      {words.map((word) => (
        <span key={word.charStart} className={styles.word} data-word>
          {word.chars.map((char) => {
            const props = charProps(char);
            const marked = char.mark.kind === "uncorrected" || char.mark.kind === "corrected";
            const caret = caretIndex === char.index;
            return (
              <span
                key={char.index}
                data-index={char.index}
                data-mark={marked || undefined}
                data-caret={caret || undefined}
                tabIndex={marked ? (focusIndex === char.index ? 0 : -1) : undefined}
                className={clsx(props.className, caret && styles.caret)}
                style={props.style}
              >
                {display(char.shown)}
              </span>
            );
          })}
        </span>
      ))}
      {caretIndex !== null && caretIndex >= lastIndex && (
        <span className={clsx(styles.word, styles.caret)} data-caret>
          {" "}
        </span>
      )}
    </>
  );
});
