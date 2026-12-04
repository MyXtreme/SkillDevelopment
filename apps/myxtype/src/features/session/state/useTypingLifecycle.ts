import { useAppDispatch, useAppSelector, useAppStore } from "../../../store/hooks";
import { selectStatus, sessionReset } from "./sessionSlice";

/** The run's status and the ways to start over. */
export function useTypingLifecycle() {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const status = useAppSelector(selectStatus);

  const reset = (keepText: boolean) =>
    dispatch(
      sessionReset({
        keepText,
        configuration: store.getState().typingPrefs.config,
      }),
    );

  return {
    status,
    /** Same text again. */
    retry: () => reset(true),
    /** A new text. */
    next: () => reset(false),
    forceExit: () => reset(false),
  };
}
