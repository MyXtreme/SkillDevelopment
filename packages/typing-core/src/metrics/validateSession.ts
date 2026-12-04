import type { EndReason, TypingStatus } from "../model/config";
import type {
  TypingSession,
  TypingSessionBody,
  TypingSessionHeader,
} from "../model/session";

const MIN_SESSION_MS = 500;

export type FinishedSession = {
  header: TypingSessionHeader & {
    id: string;
    startTimestamp: number;
    endTimestamp: number;
    reason: Exclude<EndReason, "force-exit">;
  };
  body: TypingSessionBody & { text: string; typed: string };
};

export type SessionProblem =
  | "not-finished"
  | "no-timestamps"
  | "too-short"
  | "force-exit"
  | "no-keystrokes"
  | "incomplete-data"
  | "no-samples";

const PROBLEM_MESSAGES: Record<SessionProblem, string> = {
  "not-finished": "results rendering yet session not finished.",
  "no-timestamps": "typing session finished without valid timestamp",
  "too-short": "session was too short to generate meaningfull metrics.",
  "force-exit": "session didn't take place due to force exit",
  "no-keystrokes": "no keystrokes recorded.",
  "incomplete-data": "session text was not recorded.",
  "no-samples": "no timeline snapshots were recorded.",
};

export type SessionCheck =
  | { valid: true; session: FinishedSession; message: string }
  | { valid: false; problem: SessionProblem; error: string };

const invalid = (problem: SessionProblem): SessionCheck => ({
  valid: false,
  problem,
  error: PROBLEM_MESSAGES[problem],
});

/** Whether a session can be analysed, and why not. */
export function validateSession(
  session: TypingSession,
  status: TypingStatus,
): SessionCheck {
  const { header, body } = session;

  if (status !== "finished") return invalid("not-finished");
  if (header.startTimestamp === null || header.endTimestamp === null) {
    return invalid("no-timestamps");
  }
  if (header.endTimestamp - header.startTimestamp < MIN_SESSION_MS) {
    return invalid("too-short");
  }
  if (header.reason === "force-exit") return invalid("force-exit");
  if (body.summary.gross.totalKeyPresses === 0) return invalid("no-keystrokes");

  if (header.id === null || body.text === null || body.typed === null) {
    return invalid("incomplete-data");
  }
  if (body.timeLine.length === 0) return invalid("no-samples");

  return {
    valid: true,
    session: session as FinishedSession,
    message: "success, typing session is valid",
  };
}
