import { useCallback, useRef, useState } from "react";
import {
  PERFORMANCE_THRESHOLDS,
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

    const cursor = typedText.length;
    if (intent === "insert" && status === "idle") start();
    const blocked = recorder.capture(input.key, text[cursor] ?? null, cursor);
    pauses.recordActivity();
    if (blocked) return;
    input.preventDefault();

    let nextLength: number;
    if (intent === "delete") {
      if (status === "idle" || cursor <= 0) return;
      nextLength = cursor - 1;
      setTypedText((typed) => typed.slice(0, -1));
    } else {
      nextLength = cursor + 1;
      setTypedText((typed) => typed + input.key);
      if (config.completeOn === "textEnd" && nextLength >= text.length) {
        finish("textEnd", typedText + input.key);
      }
    }

    const remaining = text.length - nextLength;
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
