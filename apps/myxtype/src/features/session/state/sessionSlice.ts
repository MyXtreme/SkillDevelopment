import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  DEFAULT_TYPING_SESSION,
  createEmptySession,
  type TypingActivity,
  type TypingConfiguration,
  type TypingEngagement,
  type TypingSession,
  type TypingStatus,
} from "@myx/typing-core";

export interface SessionState {
  activity: TypingActivity;
  status: TypingStatus;
  engagement: TypingEngagement;
  session: TypingSession;
}

const initialState: SessionState = {
  activity: "measure",
  status: "idle",
  engagement: "passive",
  session: DEFAULT_TYPING_SESSION,
};

/** The current run: its lifecycle and, once finished, its record. */
export const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    /** The first key of a run was typed. */
    sessionStarted(state) {
      state.status = "running";
    },
    /** The run ended; the recorder handed over the finished record. */
    sessionFinished(state, action: PayloadAction<TypingSession>) {
      state.session = action.payload;
      state.status = "finished";
    },
    /** Back to a fresh run: the same text again (retry) or a new one. */
    sessionReset(
      state,
      action: PayloadAction<{
        keepText: boolean;
        configuration: TypingConfiguration;
      }>,
    ) {
      const { keepText, configuration } = action.payload;
      const text = keepText ? state.session.body.text : null;
      state.session = createEmptySession(configuration, text);
      state.status = "idle";
    },
    /** The passage the user types (generated, or extended while typing). */
    textChanged(state, action: PayloadAction<string>) {
      state.session.body.text = action.payload;
    },
    engagementChanged(state, action: PayloadAction<TypingEngagement>) {
      state.engagement = action.payload;
    },
    activityChanged(state, action: PayloadAction<TypingActivity>) {
      state.activity = action.payload;
    },
  },
});

export const {
  sessionStarted,
  sessionFinished,
  sessionReset,
  textChanged,
  engagementChanged,
  activityChanged,
} = sessionSlice.actions;

interface WithSession {
  session: SessionState;
}
export const selectStatus = (state: WithSession) => state.session.status;
export const selectSession = (state: WithSession) => state.session.session;
export const selectSessionText = (state: WithSession) =>
  state.session.session.body.text;
export const selectActivity = (state: WithSession) => state.session.activity;
