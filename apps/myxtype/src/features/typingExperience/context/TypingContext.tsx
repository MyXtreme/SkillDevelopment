import {
  useMemo,
  useState,
  useContext,
  createContext,
  type ReactNode,
} from "react";
import {
  DEFAULT_TYPING_CONFIG,
  DEFAULT_TYPING_SESSION,
} from "../typingDefaults";
import type { PauseSegment } from "../typingDisplay/engine/typingObserverFactory";

import {
  DEFAULT_SPEED_METRICS_CONFIG,
  type SpeedMetricsConfig,
} from "../typingResults/speed/speedMetrics";
export interface ResultsConfiguration {
  speed: SpeedMetricsConfig;
}
export const DEFAULT_RESULTS_CONFIGURATION: ResultsConfiguration = {
  speed: DEFAULT_SPEED_METRICS_CONFIG,
};

export type TypingActivity = "measure" | "practice" | "compete" | "explore";
export type TypingStatus = "idle" | "running" | "finished";
export type TypingEngagement = "active" | "passive";

export type CompletionType = "timeEnd" | "textEnd";
export type TypingConfiguration = {
  duration: number;
  wordRange: number;
  completeOn: CompletionType;
  caretAnimation: boolean;
  difficulty: {
    punctuation: boolean;
    numbers: boolean;
    uppercase: boolean;
  };
};

export type EndReason = CompletionType | "exit" | "force-exit";
export interface Metrics {
  //TODO: Implement other metrics like consistency, burst
  wpm: number;
  accuracy: number;
  raw: number;
}

export interface TypingCounters {
  typedChars: number; // all keys pressed, mistakes included. gross
  errorChars: number; // errors even if they corrected. gross
  backspaces: number;
  otherKeys: number; // modifier or any other key
  textChars: number; // on cursor index text. net
  correctChars: number; // current correct. net
}

export interface TimeLineSnapshot extends TypingCounters {
  timeStamp: number;
  elapsedTimeMs: number;
  deltaTimeMs: number;
}
export type MistakeType =
  | "incorrect"
  | "miss"
  | "repeated"
  | "spam"
  | "doubleTap"
  | "transposed";
export interface Mistake {
  elapsedMs: number;
  index: number;
  type: MistakeType;
  typedCharacter: string;
  expectedCharacter: string;
}

export type KeyAction = "shortcut" | "delete" | "insert";

export interface KeyStroke {
  timestamp: number;
  elapsedMs: number;
  key: string;
  cursorIndex: number;
  action: KeyAction;
  correct: boolean | null;
}

export interface TypingSessionSummary {
  net: {
    totalChars: number;
    correctChars: number;
    incorrectChars: number;
  };
  gross: {
    totalKeyPresses: number;
    totalBackspaces: number;
  };
}

export interface TypingSessionHeader {
  id: string | null;
  startTimestamp: number | null;
  endTimestamp: number | null;
  configuration: TypingConfiguration;
  reason: EndReason;
}
export interface TypingSessionBody {
  text: string | null;
  typed: string | null;

  timeLine: TimeLineSnapshot[];
  pauseEvent: PauseSegment[];
  mistakeEvent: Mistake[];
  keyEvent: KeyStroke[];

  summary: TypingSessionSummary;
}

export type TypingSession = {
  header: TypingSessionHeader;
  body: TypingSessionBody;
};

type TypingState = {
  activity: TypingActivity;
  status: TypingStatus;
  engagement: TypingEngagement;
  config: TypingConfiguration;
  resultConfig: ResultsConfiguration;
  session: TypingSession;
};

type TypingAction = {
  setActivity: (activity: TypingActivity) => void;
  setStatus: (status: TypingStatus) => void;
  setEngagement: (engagement: TypingEngagement) => void;
  setConfig: (config: TypingConfiguration) => void;
  setResultConfig: (resultConfig: ResultsConfiguration) => void;
  setSession: (session: TypingSession) => void;
};

interface TypingContextType {
  typingState: TypingState;
  typingAction: TypingAction;
}

const TypingContext = createContext<TypingContextType | null>(null);

export function TypingProvider({ children }: { children: ReactNode }) {
  const [typingState, setTypingState] = useState<TypingState>({
    activity: "measure",
    status: "idle",
    engagement: "passive",
    config: DEFAULT_TYPING_CONFIG,
    resultConfig: DEFAULT_RESULTS_CONFIGURATION,
    session: DEFAULT_TYPING_SESSION,
  });

  const typingAction = useMemo<TypingAction>(
    () => ({
      setActivity: (activity) =>
        setTypingState((prev) =>
          prev.activity === activity ? prev : { ...prev, activity },
        ),
      setStatus: (status) =>
        setTypingState((prev) =>
          prev.status === status ? prev : { ...prev, status },
        ),
      setEngagement: (engagement) =>
        setTypingState((prev) =>
          prev.engagement === engagement ? prev : { ...prev, engagement },
        ),
      setConfig: (config) => setTypingState((prev) => ({ ...prev, config })),
      setResultConfig: (resultConfig) =>
        setTypingState((prev) => ({ ...prev, resultConfig })),
      setSession: (session) => setTypingState((prev) => ({ ...prev, session })),
    }),
    [],
  );

  const value = useMemo(
    () => ({ typingState, typingAction }),
    [typingState, typingAction],
  );

  return <TypingContext value={value}>{children}</TypingContext>;
}

export function useTypingContext() {
  const context = useContext(TypingContext);
  if (!context) {
    throw new Error("useTypingContext must be used within a TypingProvider");
  }
  return context;
}
