import type { KeyAction, TypingSession } from "../model/session";

export interface ReplayFrame {
  elapsedMs: number;
  cursorIndex: number;
  key: string;
  action: KeyAction;
  text: string;
}

export interface ReplayAnalysis {
  frames: ReplayFrame[];
}

/** The text as it stood after every key, for the replay player. */
export function analyzeReplay(session: TypingSession): ReplayAnalysis {
  const { keyEvent } = session.body;
  const text: string[] = [];
  const frames: ReplayFrame[] = [];

  for (const event of keyEvent) {
    const cursorIndex = Math.max(0, Math.min(event.cursorIndex, text.length));

    if (event.action === "delete") {
      if (cursorIndex > 0) text.splice(cursorIndex - 1, 1);
    } else {
      text.splice(cursorIndex, 0, event.key);
    }

    frames.push({
      elapsedMs: event.elapsedMs,
      cursorIndex:
        event.action === "delete"
          ? Math.max(0, cursorIndex - 1)
          : cursorIndex + 1,
      key: event.key,
      action: event.action,
      text: text.join(""),
    });
  }

  return { frames };
}
