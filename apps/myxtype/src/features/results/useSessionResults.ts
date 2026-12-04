import { useAppSelector } from "../../store/hooks";
import { selectSessionResults } from "./state/selectors";

/** The finished run's analysis, or why there is none. */
export function useSessionResults() {
  return useAppSelector(selectSessionResults);
}
