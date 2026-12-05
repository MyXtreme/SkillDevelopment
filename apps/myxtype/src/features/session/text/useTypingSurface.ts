import { useMemo } from "react";
import { useAppSelector } from "../../../store/hooks";
import { useTypingEngine } from "../engine/useTypingEngine";
import {
  selectTypingAppearance,
  selectTypingConfig,
} from "../preferences/typingPrefsSlice";
import { useTestProgress } from "../progress/useTestProgress";
import { selectStatus } from "../state/sessionSlice";
import { generateTextTokens } from "./textTokens";
import { useAutoScroll } from "./useAutoScroll";
import { useCaretPosition } from "./useCaretPosition";

/** Everything the live test text shows, from the engine's current state. */
export function useTypingSurface() {
  const status = useAppSelector(selectStatus);
  const config = useAppSelector(selectTypingConfig);
  const appearance = useAppSelector(selectTypingAppearance);
  const { text, typedText, elapsedSeconds } = useTypingEngine();

  const { tokens, caret } = useMemo(
    () => generateTextTokens(text, typedText),
    [text, typedText],
  );
  const { scrollOffset, setSpanRef, getSpan } = useAutoScroll(
    caret.textIndex,
    caret.extras,
  );
  const caretRef = useCaretPosition({
    getAnchor: () => getSpan(caret.textIndex),
    moveKey: `${caret.textIndex}:${caret.extras}:${appearance.visibleLines}`,
    textKey: text,
    motion: appearance.caretMotion,
  });
  const progress = useTestProgress({
    completeOn: config.completeOn,
    duration: config.duration,
    elapsedSeconds,
    caretIndex: caret.textIndex,
    text,
  });

  const idle = status === "idle" && typedText.length === 0;

  return {
    text,
    tokens,
    scrollOffset,
    setSpanRef,
    getSpan,
    caretRef,
    caretMotion: appearance.caretMotion,
    visibleLines: appearance.visibleLines,
    progress,
    showProgress: status === "running",
    // Blinks only while waiting: a moving caret never flickers.
    caretBlinks: config.caretAnimation && idle,
    idle,
  };
}
