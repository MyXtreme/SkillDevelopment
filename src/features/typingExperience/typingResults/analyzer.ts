import type {
  KeyAction,
  Mistake,
  MistakeType,
  TypingSession,
} from "../context/TypingContext";
import { analyzeSpeed, type SpeedPoint } from "./speed/speedAnalyzer";
import type { SpeedMetricsConfig } from "./speed/speedMetrics";

export type CharStatus = "correct" | "incorrect" | "idleChar";
export interface CharState {
  index: number;
  expected: string;
  typed: string | null;
  status: CharStatus;
  mistakeType: MistakeType | null;
}

export interface ReplayFrame {
  elapsedMs: number;
  cursorIndex: number;
  key: string;
  action: KeyAction;
  text: string;
}

//TODO: Real analyzing functions for character state and replay. Or corresponding chart function.
export function analyzeCharacterState(session: TypingSession) {
  const { text, typed, mistakeEvent } = session.body;
  if (!text) return [] as CharState[];

  const mistakeByIndex = new Map<number, Mistake>();
  for (const m of mistakeEvent) mistakeByIndex.set(m.index, m);

  const characterCount = Math.max(text.length, typed?.length ?? 0);
  const states: CharState[] = new Array(characterCount);

  for (let index = 0; index < characterCount; index++) {
    const expected = text[index] ?? "";
    const typedCharacter = typed?.[index] ?? null;
    const status: CharStatus =
      typedCharacter === null
        ? "idleChar"
        : typedCharacter === expected
          ? "correct"
          : "incorrect";

    states[index] = {
      index,
      expected,
      typed: typedCharacter,
      status,
      mistakeType: mistakeByIndex.get(index)?.type ?? null,
    };
  }

  return states;
}

export function analyzeReplay(session: TypingSession): ReplayFrame[] {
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

  return frames;
}

export interface DerivedTypingMetrics {
  speed: {
    wpm: number;
    raw: number;
    cpm: number;
    burst: number;
    averageWpm: number;
    peakWpm: number;
  };
  accuracy: {
    accuracy: number;
    realAccuracy: number;
    errors: {
      total: number;
      corrected: number;
      uncorrected: number;
      byType: Partial<Record<MistakeType, number>>;
    };
  };
  consistency: {
    score: number;
    variance: number;
  };
  engagement: {
    pauseTime: number;
    pauseCount: number;
    afkTime: number;
    averagePause: number;
  };
  progress: {
    completed: boolean;
    completedCharacters: number;
    totalCharacters: number;
    completion: number;
    duration: number;
  };
  speedPoint: SpeedPoint[];
}

export const createEmptyMetrics = (): DerivedTypingMetrics => ({
  speed: {
    wpm: 0,
    raw: 0,
    cpm: 0,
    burst: 0,
    averageWpm: 0,
    peakWpm: 0,
  },
  accuracy: {
    accuracy: 0,
    realAccuracy: 0,
    errors: {
      total: 0,
      corrected: 0,
      uncorrected: 0,
      byType: {},
    },
  },
  consistency: {
    score: 0,
    variance: 0,
  },
  engagement: {
    pauseTime: 0,
    pauseCount: 0,
    afkTime: 0,
    averagePause: 0,
  },
  progress: {
    completed: false,
    completedCharacters: 0,
    totalCharacters: 0,
    completion: 0,
    duration: 0,
  },
  speedPoint: [],
});

const METRICS_SPEED_CONFIG: SpeedMetricsConfig = {
  visible: ["wpm", "rawWpm", "cpm", "burstWpm", "rollingWpm"],
  rollingWindowSec: 1,
  burstWindowSec: 3,
};

export function analyzeMetrics(session: TypingSession): DerivedTypingMetrics {
  const { header, body } = session;
  const { timeLine, mistakeEvent, pauseEvent, summary, text } = body;

  const durationMs =
    header.reason === "timeEnd"
      ? header.configuration.duration * 1000
      : timeLine.at(-1)?.elapsedTimeMs || 1;

  const { series, summary: speed } = analyzeSpeed(
    session,
    METRICS_SPEED_CONFIG,
  );

  const cpm = speed.cpm ?? 0;
  const wpm = speed.wpm ?? 0;
  const rawWpm = speed.rawWpm ?? 0;
  const burst = speed.burstWpm ?? 0;

  let sumWpm = 0,
    sumWpmSq = 0,
    peakWpm = 0;
  for (const point of series) {
    const momentary = point.rollingWpm ?? 0;
    sumWpm += momentary;
    sumWpmSq += momentary * momentary;
    if (momentary > peakWpm) peakWpm = momentary;
  }

  const n = series.length;
  const avgWpm = n > 0 ? sumWpm / n : wpm;
  const variance = n > 1 ? Math.max(0, sumWpmSq / n - avgWpm * avgWpm) : 0;
  const consistencyScore =
    avgWpm > 0 ? Math.max(0, 100 * (1 - Math.sqrt(variance) / avgWpm)) : 100;

  const totalErrors = mistakeEvent.length;
  const uncorrectedErrs = summary.net.incorrectChars;
  const correctedErrs = Math.max(totalErrors - uncorrectedErrs, 0);
  const errorsByType: Partial<Record<MistakeType, number>> = {};
  mistakeEvent.forEach((m) => {
    errorsByType[m.type] = (errorsByType[m.type] || 0) + 1;
  });

  const accuracy =
    summary.net.totalChars > 0
      ? (summary.net.correctChars / summary.net.totalChars) * 100
      : 100;
  const realAccuracy =
    summary.gross.totalKeyPresses > 0
      ? ((summary.gross.totalKeyPresses -
          totalErrors -
          summary.gross.totalBackspaces) /
          summary.gross.totalKeyPresses) *
        100
      : 100;

  let pauseTime = 0,
    pauseCount = 0,
    afkTime = 0;
  pauseEvent.forEach((pauseSegment) => {
    const duration = pauseSegment.durationMs ?? 0;
    if (pauseSegment.type === "afk") afkTime += duration;
    else pauseTime += duration;
    pauseCount++;
  });
  const averagePause = pauseCount > 0 ? (pauseTime + afkTime) / pauseCount : 0;

  const completed = header.reason !== "force-exit";
  const completedCharacters = summary.net.totalChars;
  const totalCharacters = text?.length || completedCharacters || 1;
  const completion = Math.min(
    (completedCharacters / totalCharacters) * 100,
    100,
  );

  const format = (x: number) => Math.round(x);
  return {
    speed: {
      wpm: format(wpm),
      raw: format(rawWpm),
      cpm: format(cpm),
      burst: format(burst),
      averageWpm: format(avgWpm),
      peakWpm: format(peakWpm),
    },
    accuracy: {
      accuracy: format(accuracy),
      realAccuracy: format(realAccuracy),
      errors: {
        total: totalErrors,
        corrected: correctedErrs,
        uncorrected: uncorrectedErrs,
        byType: errorsByType,
      },
    },
    consistency: {
      score: format(consistencyScore),
      variance: format(variance),
    },
    engagement: {
      pauseTime,
      pauseCount,
      afkTime,
      averagePause: format(averagePause),
    },
    progress: {
      completed,
      completedCharacters,
      totalCharacters,
      completion: format(completion),
      duration: durationMs,
    },
    speedPoint: series,
  };
}
