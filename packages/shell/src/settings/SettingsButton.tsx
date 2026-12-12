import clsx from "clsx";
import { Settings } from "lucide-react";
import { IconButton } from "@myx/ui";
import { useSettingsOverlay } from "./useSettingsOverlay";

export interface SettingsButtonProps {
  /** Faded out and inert to the pointer (focused layout). */
  hidden?: boolean;
}

/** The navigation gear; opens the shared settings overlay. */
export function SettingsButton({ hidden = false }: SettingsButtonProps) {
  const { open, onOpen } = useSettingsOverlay();
  return (
    <IconButton
      className={clsx({ "fade-out": hidden })}
      label="Settings"
      title="Settings"
      motion="spin-ccw"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
    >
      <Settings size={24} aria-hidden="true" />
    </IconButton>
  );
}
