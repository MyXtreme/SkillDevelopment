import { useCallback } from "react";
import { useTypingContext } from "./context/TypingContext";
import type { TypingSession } from "@myx/typing-core";
import { useAppContext } from "../../app/appContext";

interface Handler {
  retry: () => void;
  continue: () => void;
  forceExit: () => void;
}
export function useTypingLifecycle() {
  const { action } = useAppContext();
  const { typingState, typingAction } = useTypingContext();

  const createEmptySession = useCallback(
    (preservedText: string | null = null): TypingSession => {
      return {
        header: {
          id: null,
          startTimestamp: null,
          endTimestamp: null,
          configuration: typingState.config,
          reason: "exit",
        },
        body: {
          text: preservedText,
          typed: "",
          timeLine: [],

          pauseEvent: [],
          mistakeEvent: [],
          keyEvent: [],
          summary: {
            net: {
              totalChars: 0,
              correctChars: 0,
              incorrectChars: 0,
            },
            gross: {
              totalKeyPresses: 0,
              totalBackspaces: 0,
            },
          },
        },
      };
    },
    [typingState.config],
  );

  const handleRetry = useCallback(() => {
    const currentTextSnapshot = typingState.session.body.text;

    action.changeLayoutMode("normal");
    typingAction.setSession(createEmptySession(currentTextSnapshot));
    typingAction.setStatus("idle");
  }, [typingState.session.body.text, typingAction, action, createEmptySession]);

  const handleNext = useCallback(() => {
    action.changeLayoutMode("normal");
    typingAction.setSession(createEmptySession(null));
    typingAction.setStatus("idle");
  }, [typingAction, action, createEmptySession]);

  const handleForceExit = useCallback(() => {
    action.changeLayoutMode("normal");
    typingAction.setSession(createEmptySession(null));
    typingAction.setStatus("idle");
  }, [typingAction, action, createEmptySession]);

  const handler: Handler = {
    retry: handleRetry,
    continue: handleNext,
    forceExit: handleForceExit,
  };

  return {
    status: typingState.status,
    activity: typingState.activity,
    handler,
  };
}
