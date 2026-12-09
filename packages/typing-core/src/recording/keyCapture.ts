import type { KeyAction, KeyStroke, Mistake } from "../model/session";
import { classifyKeystroke, initialStreakState } from "./classifyKeystroke";
import {
  countDelete,
  countInsert,
  countOtherKey,
  countSpace,
  type TextDelta,
} from "./counters";
import type { RecordingContext } from "./recordingContext";
import type { WordKey } from "./wordInput";

export type KeyCapture = ReturnType<typeof createKeyCapture>;

/**
 * Turns each resolved key into key and mistake events and the matching
 * counter transition. What a key means is decided by classifyKeystroke and
 * the counter transitions; time comes from the shared clock.
 */
export function createKeyCapture(context: RecordingContext) {
  let mistakeEvent: Mistake[] = [];
  let keyEvent: KeyStroke[] = [];
  /** What every raw character currently typed added to the text, for undo. */
  let typedDeltas: TextDelta[] = [];
  let streakState = initialStreakState();

  const reset = () => {
    mistakeEvent = [];
    keyEvent = [];
    typedDeltas = [];
    streakState = initialStreakState();
  };

  const countOther = () => {
    context.counters = countOtherKey(context.counters);
  };

  /**
   * Records a key, already resolved against the words (see resolveWordKey).
   * Returns true when the key must not change the typed input: ignored and
   * blocked keys are counted but never typed.
   */
  const capture = (
    key: string,
    wordKey: WordKey,
    cursorIndex: number,
  ): boolean => {
    const timestamp = context.clock.wallNow();
    const elapsedMs = Math.round(context.clock.elapsedMs());
    const stroke = (action: KeyAction, textIndex: number, correct: boolean | null) =>
      keyEvent.push({ timestamp, elapsedMs, key, cursorIndex, textIndex, action, correct });
    const mistake = (
      type: Mistake["type"],
      index: number,
      typedCharacter: string,
      expectedCharacter: string,
    ) =>
      mistakeEvent.push({ elapsedMs, index, type, typedCharacter, expectedCharacter });

    switch (wordKey.kind) {
      case "ignore":
        // A space before any letter, or text that has run out: counted like
        // any other non-typing key. A backspace that removes nothing is
        // still a backspace.
        context.counters =
          key === "Backspace"
            ? countDelete(context.counters, undefined)
            : countOtherKey(context.counters);
        return true;

      case "delete":
        stroke("delete", wordKey.textIndex, null);
        context.counters = countDelete(context.counters, typedDeltas.pop());
        streakState = initialStreakState();
        return false;

      case "space": {
        for (const { index, expected } of wordKey.skipped) {
          mistake("miss", index, " ", expected);
        }
        const spaced = countSpace(context.counters, wordKey.skipped.length);
        context.counters = spaced.counters;
        typedDeltas.push(spaced.delta);
        streakState = initialStreakState();
        stroke("insert", wordKey.textIndex, true);
        return false;
      }

      case "extra": {
        context.counters = countInsert(context.counters, false, wordKey.blocked);
        streakState = initialStreakState();
        if (wordKey.blocked) return true;
        mistake("extra", wordKey.textIndex, key, "");
        typedDeltas.push({ textChars: 1, correctChars: 0 });
        stroke("insert", wordKey.textIndex, false);
        return false;
      }

      case "letter": {
        const { type, shouldBlock, nextState } = classifyKeystroke(
          key,
          wordKey.expected,
          streakState,
        );
        streakState = nextState;
        const isCorrect = type === null;
        context.counters = countInsert(context.counters, isCorrect, shouldBlock);
        if (type !== null) {
          mistake(type, wordKey.textIndex, key, wordKey.expected);
        }
        if (shouldBlock) return true;
        typedDeltas.push({ textChars: 1, correctChars: isCorrect ? 1 : 0 });
        stroke("insert", wordKey.textIndex, isCorrect);
        return false;
      }
    }
  };

  return {
    reset,
    capture,
    countOtherKey: countOther,
    events: () => ({ keyEvent, mistakeEvent }),
  };
}
