import { useSelector } from "react-redux";
import { selectIsImmersive, selectTheme } from "./shellReducer";

/** What the shell frame needs from the store. */
export function useShellChrome() {
  return {
    immersive: useSelector(selectIsImmersive),
    theme: useSelector(selectTheme),
  };
}
