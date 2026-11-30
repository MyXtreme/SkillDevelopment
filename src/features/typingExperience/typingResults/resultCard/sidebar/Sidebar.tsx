import { useMemo } from "react";
import type { MistakeType } from "../../../context/TypingContext";
import type { TypingAnalysis } from "../../analyzer";
import { MISTAKE_META } from "../../accuracy/mistakeMeta";
import {
  RHYTHM_META,
  RHYTHM_TYPES_IN_ORDER,
  type RhythmType,
} from "../../rhythm/rhythmAnalyzer";
import type { PassageWord } from "../passageModel";
import { useResultActions, useResultSync } from "../ResultSyncContext";
import { PassageMinimap } from "./PassageMinimap";
import { StackedBar, type BarSegment } from "./StackedBar";
import styles from "./sidebar.module.css";

const SLOTS = 6;
const pct = (share: number) =>
  share > 0 && share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`;
const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

function mistakeSegments(results: TypingAnalysis): BarSegment[] {
  return results.accuracy.breakdown.tallies.map((tally) => {
    const meta = MISTAKE_META[tally.type];
    const streaks = tally.type === "spam";
    return {
      key: tally.type,
      share: tally.share,
      colorVar: meta.colorVar,
      texture: meta.texture,
      label: meta.label,
      value: String(tally.units),
      detail: streaks
        ? `${tally.units} streak${tally.units === 1 ? "" : "s"} · ${tally.events} keys · ${pct(tally.share)}`
        : `${tally.units} · ${pct(tally.share)}`,
    };
  });
}

function rhythmSegments(results: TypingAnalysis): BarSegment[] {
  const { shareByType, totalMs } = results.rhythm;
  return RHYTHM_TYPES_IN_ORDER.filter((type) => shareByType[type] > 0).map(
    (type) => {
      const meta = RHYTHM_META[type];
      return {
        key: type,
        share: shareByType[type],
        colorVar: meta.colorVar,
        texture: meta.texture,
        label: meta.label,
        value: pct(shareByType[type]),
        detail: `${secs(shareByType[type] * totalMs)} · ${meta.description}`,
      };
    },
  );
}

interface SidebarProps {
  results: TypingAnalysis;
  words: readonly PassageWord[];
}

/** Mode switcher bar on top, passage minimap below. */
export function Sidebar({ results, words }: SidebarProps) {
  const view = useResultSync((state) => state.view);
  const { toggleView, setHighlight } = useResultActions();
  const inspect = view === "inspect";

  const mistakes = useMemo(() => mistakeSegments(results), [results]);
  const rhythm = useMemo(() => rhythmSegments(results), [results]);

  return (
    <aside className={styles.sidebar} aria-label="Breakdown and passage map">
      <StackedBar
        title={inspect ? "Rhythm" : "Mistakes"}
        actionHint={inspect ? "back to graph" : "inspect passage"}
        slots={SLOTS}
        segments={inspect ? rhythm : mistakes}
        emptyLabel={inspect ? "no rhythm data" : "no mistakes"}
        mode={view}
        onActivate={toggleView}
        onHighlight={(key) =>
          setHighlight(
            key === null
              ? null
              : inspect
                ? { kind: "rhythm", type: key as RhythmType }
                : { kind: "mistake", type: key as MistakeType },
          )
        }
      />
      <div className={styles.mapHead} aria-hidden="true">
        <span>passage</span>
        <span className={styles.mapHint}>{inspect ? "drag" : "hover · click"}</span>
      </div>
      <PassageMinimap
        words={words}
        timeline={results.timeline}
        rhythm={results.rhythm.segments}
      />
    </aside>
  );
}
