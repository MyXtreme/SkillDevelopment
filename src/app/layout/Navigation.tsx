import clsx from "clsx";
import { Settings, UserRound } from "lucide-react";
import { useAppContext } from "../appContext";

export default function Navigation() {
  const { app } = useAppContext();
  const immersive = app.layoutMode === "focused";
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
      >
        <UserRound size={24} aria-hidden="true" />
      </button>
    </nav>
  );
}
