import clsx from "clsx";
import { Fragment } from "react";
import { ProgressDisplay } from "../progress/ProgressDisplay";
import { useTypingSurface } from "./useTypingSurface";
import styles from "./typing-text.module.css";

export default function TypingText() {
  const { tokens, scrollOffset, setSpanRef, progress, showProgress, caretAnimated } =
    useTypingSurface();

  return (
    <div className={styles.typingText}>
      <div
        className={clsx(styles.testProgress, {
          "fade-out": !showProgress,
        })}
      >
        <ProgressDisplay progress={progress} />
      </div>
      <div className={styles.typingArea}>
        <div
          className={styles.typingContent}
          style={{ transform: `translateY(-${scrollOffset}px)` }}
        >
          {tokens.map((token, index) => (
            <Fragment key={`${token.char}-${index}`}>
              <span
                ref={setSpanRef(index)}
                className={clsx(styles[token.classNameKey], {
                  [styles.caretAnchor]: token.isCaretBefore,
                })}
              >
                {token.isCaretBefore && (
                  <span
                    className={clsx(styles.caretIndicator, {
                      [styles.caretAnimated]: caretAnimated,
                    })}
                    aria-hidden="true"
                  />
                )}
                {token.char}
              </span>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
