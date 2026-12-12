import clsx from "clsx";
import { ProgressDisplay } from "../progress/ProgressDisplay";
import { StartLineUnderline } from "./StartLineUnderline";
import { useTypingSurface } from "./useTypingSurface";
import styles from "./typing-text.module.css";

export default function TypingText() {
  const {
    text,
    tokens,
    setSpanRef,
    getSpan,
    caretRef,
    caretMotion,
    caretBlinks,
    textStyle,
    layoutKey,
    startLineCue,
    scrollOffset,
    progress,
    progressAppearance,
    showProgress,
    idle,
  } = useTypingSurface();

  return (
    <div className={styles.typingText}>
      <div
        className={clsx(styles.testProgress, {
          "fade-out": !showProgress,
        })}
      >
        <ProgressDisplay progress={progress} appearance={progressAppearance} />
      </div>
      <div className={styles.typingArea} style={textStyle}>
        <div
          className={styles.typingContent}
          style={{ transform: `translateY(-${scrollOffset}px)` }}
        >
          {tokens.map((token) =>
            token.kind === "text" ? (
              <span
                key={token.index}
                ref={setSpanRef(token.index)}
                className={styles[token.classNameKey]}
              >
                {token.char}
              </span>
            ) : (
              <span key={token.key} className={styles.extraChar}>
                {token.char}
              </span>
            ),
          )}
          {/* Where the caret rests once the last character is typed. */}
          <span ref={setSpanRef(text.length)} className={styles.endAnchor} />
          <span
            ref={caretRef}
            className={styles.caret}
            data-motion={caretMotion}
            data-blink={caretBlinks}
            aria-hidden="true"
          />
          {startLineCue && (
            <StartLineUnderline
              getSpan={getSpan}
              textKey={text}
              layoutKey={layoutKey}
              visible={idle}
            />
          )}
        </div>
      </div>
    </div>
  );
}
