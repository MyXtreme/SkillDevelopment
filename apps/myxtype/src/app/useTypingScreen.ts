import { selectIsImmersive } from "@myx/shell";
import { useTypingLifecycle } from "../features/session/state/useTypingLifecycle";
import { useAppSelector } from "../store/hooks";

/** Which half of the typing screen shows: the test or its results. */
export function useTypingScreen() {
  const { status, retry, next } = useTypingLifecycle();
  return {
    showTest: status === "idle" || status === "running",
    showResults: status === "finished",
    immersive: useAppSelector(selectIsImmersive),
    retry,
    next,
  };
}
