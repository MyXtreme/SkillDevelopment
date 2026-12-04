import { useState } from "react";
import {
  createPauseObserver,
  createSessionRecorder,
  type TypingConfiguration,
} from "@myx/typing-core";
import { useAppDispatch } from "../../../store/hooks";
import { engagementChanged } from "../state/sessionSlice";

/**
 * One recorder and pause observer per mounted test. Engagement (typing or
 * away) is reported to the store as the observer notices it.
 */
export function useSessionRecorder(config: TypingConfiguration) {
  const dispatch = useAppDispatch();
  const [recorder] = useState(() => createSessionRecorder(config));
  const [pauses] = useState(() =>
    createPauseObserver(() => recorder.getElapsedMs(), {
      onAfkStart: () => dispatch(engagementChanged("passive")),
      onResume: () => dispatch(engagementChanged("active")),
    }),
  );
  return { recorder, pauses };
}
