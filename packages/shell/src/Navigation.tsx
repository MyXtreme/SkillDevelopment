import clsx from "clsx";
import { Settings, UserRound } from "lucide-react";
import { IconButton } from "@myx/ui";

export interface NavigationProps {
  /** The app's part of the MyX name: "type" → MyXtype. */
  appName: string;
  immersive: boolean;
  onOpenSettings?: () => void;
  onOpenProfile?: () => void;
}

export function Navigation({
  appName,
  immersive,
  onOpenSettings,
  onOpenProfile,
}: NavigationProps) {
  return (
    <nav className="section" id="navigation">
      {/* TODO: add logo */}
      <div className="container">
        <h1>MyX{appName}</h1>
        <IconButton
          className={clsx({ "fade-out": immersive })}
          label="Settings"
          title="settings"
          motion="spin-ccw"
          onClick={onOpenSettings}
        >
          <Settings size={24} aria-hidden="true" />
        </IconButton>
      </div>
      <IconButton
        className={clsx({ "fade-out": immersive })}
        label="Profile"
        title="profile"
        motion="tilt"
        onClick={onOpenProfile}
      >
        <UserRound size={24} aria-hidden="true" />
      </IconButton>
    </nav>
  );
}
