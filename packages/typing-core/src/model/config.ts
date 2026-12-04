/** Why the user is typing; configuration belongs to the activity. */
export type TypingActivity = "measure" | "practice" | "compete" | "explore";
export type TypingStatus = "idle" | "running" | "finished";
export type TypingEngagement = "active" | "passive";

export type CompletionType = "timeEnd" | "textEnd";
export type EndReason = CompletionType | "exit" | "force-exit";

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
