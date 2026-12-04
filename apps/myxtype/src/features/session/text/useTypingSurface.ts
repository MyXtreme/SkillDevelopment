import { useMemo } from "react";
import { useAppSelector } from "../../../store/hooks";
import { useTypingEngine } from "../engine/useTypingEngine";
import { selectTypingConfig } from "../preferences/typingPrefsSlice";
import { useTestProgress } from "../progress/useTestProgress";
import { selectStatus } from "../state/sessionSlice";
import { generateTextTokens } from "./textTokens";
import { useAutoScroll } from "./useAutoScroll";

/** Everything the live test text shows, from the engine's current state. */
export function useTypingSurface() {
  const status = useAppSelector(selectStatus);
  const config = useAppSelector(selectTypingConfig);
  const { text, typedText, elapsedSeconds } = useTypingEngine();

  const tokens = useMemo(
    () => generateTextTokens(text, typedText),
    [text, typedText],
  );
  const { scrollOffset, setSpanRef } = useAutoScroll(typedText.length);
  const progress = useTestProgress({
    completeOn: config.completeOn,
    duration: config.duration,
    elapsedSeconds,
    typedLength: typedText.length,
    text,
  });

  return {
    tokens,
    scrollOffset,
    setSpanRef,
    progress,
    showProgress: status === "running",
    caretAnimated: config.caretAnimation,
  };
}
