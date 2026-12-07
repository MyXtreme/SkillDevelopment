import { useCallback, useRef, useState } from "react";
import {
  PERFORMANCE_THRESHOLDS,
  alignWords,
  completesText,
  resolveWordKey,
  routeKey,
  type EndReason,
} from "@myx/typing-core";
import { useLatestRef } from "@myx/hooks";
import { useInputManager, type InputKeyEvent } from "@myx/input";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { selectTypingConfig } from "../preferences/typingPrefsSlice";
import {
  selectStatus,
  sessionFinished,
  sessionStarted,
} from "../state/sessionSlice";
import { extendText } from "../state/textThunks";
import { useRunClock } from "./useRunClock";
import { useSessionRecorder } from "./useSessionRecorder";
import { useSessionText } from "./useSessionText";

/**
 * Orchestrates a run: routes each key, records it, updates the typed text,
 * and starts or finishes the session. What a key means (routeKey), how it is
 * classified (recorder) and when time runs out (run clock) live elsewhere.
 */
export function useTypingEngine() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectStatus);
  const config = useAppSelector(selectTypingConfig);
  const text = useSessionText();
  const [typedText, setTypedText] = useState("");
  const { recorder, pauses } = useSessionRecorder(config);
  const finishing = useRef(false);
  const latest = useLatestRef({ status, config, text, typedText });

  const start = useCallback(() => {
    recorder.start(latest.current.config);
    pauses.start();
    finishing.current = false;
    dispatch(sessionStarted());
  }, [recorder, pauses, latest, dispatch]);

  const finish = useCallback(
    (reason: Exclude<EndReason, "exit" | "force-exit">, typed?: string) => {
      if (finishing.current || !recorder.recording) return;
      finishing.current = true;
      recorder.tick();
      const { text, typedText } = latest.current;
      const session = recorder.stop(
        reason,
        text,
        typed ?? typedText,
        pauses.stop(),
      );
      dispatch(sessionFinished(session));
    },
    [recorder, pauses, latest, dispatch],
  );

  const onKey = (input: InputKeyEvent) => {
    const { status, config, text, typedText } = latest.current;
    const intent = routeKey(input, {
      status,
      config,
      recording: recorder.recording,
      elapsedMs: recorder.getElapsedMs(),
    });
    if (intent === "ignore") return;
    if (intent === "otherKey") return recorder.countOtherKey();
    if (intent === "timeUp") return finish("timeEnd");

    const wordKey = resolveWordKey(text, typedText, input.key);
    if (status === "idle") {
      // Only a letter starts the run. A space or backspace first does
      // nothing here and keeps its default (Space still presses a button).
      if (wordKey.kind !== "letter" && wordKey.kind !== "extra") return;
      start();
    }
    // During a run every key belongs to the test, ignored ones included.
    input.preventDefault();
    const blocked = recorder.capture(input.key, wordKey, typedText.length);
    pauses.recordActivity();
    if (blocked) return;

    const next =
      wordKey.kind === "delete" ? typedText.slice(0, -1) : typedText + input.key;
    setTypedText(next);
    if (
      config.completeOn === "textEnd" &&
      wordKey.kind !== "delete" &&
      (completesText(text, next) || (wordKey.kind === "space" && wordKey.lastWord))
    ) {
      finish("textEnd", next);
    }

    const remaining = text.length - alignWords(text, next).caret.textIndex;
    if (
      config.completeOn === "timeEnd" &&
      remaining <= PERFORMANCE_THRESHOLDS.REMAINING_BUFFER_THRESHOLD
    ) {
      dispatch(extendText());
    }
  };
  useInputManager({ onInputReceive: onKey });

  const elapsedSeconds = useRunClock({
    running: status === "running",
    getElapsedMs: recorder.getElapsedMs,
    onTick: () => {
      if (recorder.recording) recorder.tick();
    },
    timeLimitMs: config.completeOn === "timeEnd" ? config.duration * 1000 : null,
    onTimeUp: () => finish("timeEnd"),
  });

  return { text, typedText, elapsedSeconds };
}
