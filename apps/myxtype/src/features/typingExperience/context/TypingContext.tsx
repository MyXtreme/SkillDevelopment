import {
  useMemo,
  useState,
  useContext,
  createContext,
  type ReactNode,
} from "react";
import {
  DEFAULT_RESULTS_CONFIGURATION,
  DEFAULT_TYPING_CONFIG,
  DEFAULT_TYPING_SESSION,
  type ResultsConfiguration,
  type TypingActivity,
  type TypingConfiguration,
  type TypingEngagement,
  type TypingSession,
  type TypingStatus,
} from "@myx/typing-core";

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

// eslint-disable-next-line react-refresh/only-export-components
export function useTypingContext() {
  const context = useContext(TypingContext);
  if (!context) {
    throw new Error("useTypingContext must be used within a TypingProvider");
  }
  return context;
}
