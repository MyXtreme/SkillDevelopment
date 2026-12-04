import { generateText, type TypingConfiguration } from "@myx/typing-core";
import type { AppThunk } from "../../../store/store";
import { textChanged } from "./sessionSlice";

/** A passage for this configuration: exact words for word tests. */
export const textFor = (config: TypingConfiguration, exactWords = true) =>
  generateText({
    ...config.difficulty,
    wordCount:
      exactWords && config.completeOn === "textEnd" ? config.wordRange : null,
  });

/** Generates a passage when the session has none (new test, next). */
export const ensureText = (): AppThunk => (dispatch, getState) => {
  const { session, typingPrefs } = getState();
  if (session.session.body.text !== null) return;
  dispatch(textChanged(textFor(typingPrefs.config)));
};

/** A new passage for the current configuration (settings changed). */
export const regenerateText = (): AppThunk => (dispatch, getState) => {
  dispatch(textChanged(textFor(getState().typingPrefs.config)));
};

/** Timed tests never run out of text: more words are appended. */
export const extendText = (): AppThunk => (dispatch, getState) => {
  const { session, typingPrefs } = getState();
  const current = session.session.body.text ?? "";
  dispatch(textChanged(current + textFor(typingPrefs.config, false)));
};

/** Settings that change which passage fits the test. */
export const textConfigChanged = (
  previous: TypingConfiguration,
  next: TypingConfiguration,
) =>
  previous.completeOn !== next.completeOn ||
  previous.wordRange !== next.wordRange ||
  previous.difficulty !== next.difficulty;
