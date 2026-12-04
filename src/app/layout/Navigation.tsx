import clsx from "clsx";
import { Settings, UserRound } from "lucide-react";
import { useIconMotion } from "../../hooks/iconMotion/useIconMotion";
import { useAppContext } from "../appContext";

export default function Navigation() {
  const { app } = useAppContext();
  const immersive = app.layoutMode === "focused";
  const settingsMotion = useIconMotion("spin-ccw");
  const profileMotion = useIconMotion("tilt");
  return (
    <nav className="section" id="navigation">
      {/* TODO: add logo */}
      <div className="container">
        <h1>MyXtype</h1>
        {/* TODO: open settings */}
        <button
          type="button"
          className={clsx("icon-button", { "fade-out": immersive })}
          aria-label="Settings"
          title="settings"
          {...settingsMotion}
        >
          <Settings size={24} aria-hidden="true" />
        </button>
      </div>
      {/* TODO: open profile */}
      <button
        type="button"
        className={clsx("icon-button", { "fade-out": immersive })}
        aria-label="Profile"
        title="profile"
        {...profileMotion}
      >
        <UserRound size={24} aria-hidden="true" />
      </button>
    </nav>
  );
}
