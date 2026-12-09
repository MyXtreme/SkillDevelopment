import { useEffect, useState } from "react";
import {
  createSessionRecorder,
  type TypingConfiguration,
} from "@myx/typing-core";
import { useAppDispatch } from "../../../store/hooks";
import { engagementChanged } from "../state/sessionSlice";

/**
 * One recorder per mounted test; it starts and stops all of its parts
 * together. Engagement (typing or away) is reported to the store as the
 * recorder notices it. A run still going on unmount is dropped.
 */
export function useSessionRecorder(config: TypingConfiguration) {
  const dispatch = useAppDispatch();
  const [recorder] = useState(() =>
    createSessionRecorder(config, {
      onAfkStart: () => dispatch(engagementChanged("passive")),
      onResume: () => dispatch(engagementChanged("active")),
    }),
  );
  useEffect(() => () => recorder.abort(), [recorder]);
  return recorder;
}
