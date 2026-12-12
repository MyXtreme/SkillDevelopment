import { useId } from "react";
import { useModalDialog } from "@myx/hooks";

/** The sheet's native dialog wiring and the id naming it. */
export function useSheet(open: boolean, onClose: () => void) {
  const dialog = useModalDialog(open, onClose);
  const titleId = useId();
  return { dialog, titleId };
}
