import { useDispatch, useSelector } from "react-redux";
import { settingsClosed, settingsOpened } from "../state/settingsSlice";
import { selectSettingsOpen } from "../state/shellReducer";

/** The shared overlay's open state, for the gear and the dialog. */
export function useSettingsOverlay() {
  const dispatch = useDispatch();
  const open = useSelector(selectSettingsOpen);
  return {
    open,
    onOpen: () => dispatch(settingsOpened()),
    onClose: () => dispatch(settingsClosed()),
  };
}
