import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { selectSessionText } from "../state/sessionSlice";
import { ensureText } from "../state/textThunks";

/** The passage of the current test; one is generated when there is none. */
export function useSessionText(): string {
  const dispatch = useAppDispatch();
  const text = useAppSelector(selectSessionText);

  useEffect(() => {
    if (text === null) dispatch(ensureText());
  }, [text, dispatch]);

  return text ?? "";
}
