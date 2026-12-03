import { formatClock } from "../../../../typingUtils/formatters";
import type { ReplayPlayer } from "./useReplayPlayer";
import styles from "./replay-bar.module.css";

function PlayIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3 2.2v7.6c0 .4.4.6.7.4l6-3.8c.3-.2.3-.6 0-.8l-6-3.8c-.3-.2-.7 0-.7.4Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <rect x="2.5" y="2" width="2.5" height="8" rx="0.6" />
      <rect x="7" y="2" width="2.5" height="8" rx="0.6" />
    </svg>
  );
}

function RestartIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={styles.stroke}>
      <path d="M2.5 6a3.5 3.5 0 1 0 1-2.5" />
      <path d="M2.5 1.5v2.2h2.2" />
    </svg>
  );
}

const clock = (ms: number) => formatClock(ms, false, true);

/** Outlined replay controls under the passage. */
export function ReplayBar({ player }: { player: ReplayPlayer }) {
  const disabled = player.totalMs <= 0;
  return (
    <div className={styles.bar} role="group" aria-label="Replay">
      <button
        type="button"
        className={styles.button}
        onClick={player.toggle}
        disabled={disabled}
        aria-label={player.playing ? "Pause replay" : "Play replay"}
      >
        {player.playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      <span className={styles.divider} aria-hidden="true" />
      <button
        type="button"
        className={styles.button}
        onClick={player.restart}
        disabled={disabled}
        aria-label="Restart replay"
      >
        <RestartIcon />
      </button>
      <span className={styles.divider} aria-hidden="true" />

      <input
        className={styles.scrubber}
        type="range"
        min={0}
        max={Math.max(1, Math.round(player.totalMs))}
        step={10}
        value={Math.round(player.elapsedMs)}
        disabled={disabled}
        aria-label="Replay position"
        aria-valuetext={`${clock(player.elapsedMs)} of ${clock(player.totalMs)}`}
        onChange={(event) => player.seek(Number(event.currentTarget.value))}
      />

      <span className={styles.time}>
        {clock(player.elapsedMs)}
        <span className={styles.total}> / {clock(player.totalMs)}</span>
      </span>
      <span className={styles.divider} aria-hidden="true" />
      <button
        type="button"
        className={styles.rate}
        onClick={player.cycleRate}
        aria-label={`Replay speed ${player.rate} times, change`}
      >
        {player.rate}×
      </button>
      {player.engaged && (
        <>
          <span className={styles.divider} aria-hidden="true" />
          <button
            type="button"
            className={styles.rate}
            onClick={player.exit}
            aria-label="Stop replay and show the annotated passage"
          >
            done
          </button>
        </>
      )}
    </div>
  );
}
