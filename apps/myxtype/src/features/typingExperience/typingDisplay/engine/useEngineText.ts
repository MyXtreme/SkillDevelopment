import { useState, useEffect, useCallback, useRef } from "react";
import { useTypingContext } from "../../context/TypingContext";
import { generateText, type TypingConfiguration } from "@myx/typing-core";

const textFor = (config: TypingConfiguration, exactWords: boolean) =>
  generateText({
    ...config.difficulty,
    wordCount:
      exactWords && config.completeOn === "textEnd" ? config.wordRange : null,
  });

export function useEngineText() {
  const { typingState, typingAction } = useTypingContext();
  const { status, config, session } = typingState;
  const sessionText = session.body.text;

  const [currentText, setCurrentText] = useState<string>(() => {
    return (
      sessionText ||
      textFor(config, true)
    );
  });

  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    if (status !== "idle") return;

    let targetText = "";

    if (sessionText) {
      targetText = sessionText;
    } else {
      targetText = textFor(config, true);
    }

    setCurrentText(targetText);

    if (sessionText !== targetText) {
      typingAction.setSession({
        ...session,
        body: { ...session.body, text: targetText },
      });
    }
  }, [status, config.difficulty, config.completeOn, config.wordRange]);

  const appendBuffer = useCallback(() => {
    const extraText = textFor(configRef.current, false);
    setCurrentText((prev) => {
      const updatedText = prev + extraText;
      typingAction.setSession({
        ...typingState.session,
        body: {
          ...typingState.session.body,
          text: updatedText,
        },
      });
      return updatedText;
    });
  }, [typingAction, typingState.session]);

  return { currentText, appendBuffer };
}
