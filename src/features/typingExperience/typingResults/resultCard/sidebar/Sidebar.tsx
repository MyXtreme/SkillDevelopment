import { useCallback, useMemo } from "react";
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
      label: meta.label,
      count: streaks
        ? `${tally.units} streak${tally.units === 1 ? "" : "s"} · ${tally.events} keys`
        : String(tally.units),
      percent: pct(tally.share),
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
        label: meta.label,
        count: secs(shareByType[type] * totalMs),
        percent: pct(shareByType[type]),
      };
    },
  );
}

interface SidebarProps {
  results: TypingAnalysis;
  words: readonly PassageWord[];
  /** In the edge dock on narrow screens, not beside the canvas. */
  docked?: boolean;
}

/** Breakdown bar on top (rhythm with the graph, mistakes with the passage); the minimap takes the rest. */
export function Sidebar({ results, words, docked = false }: SidebarProps) {
  const view = useResultSync((state) => state.view);
  const { setHighlight } = useResultActions();
  const inspect = view === "inspect";

  const mistakes = useMemo(() => mistakeSegments(results), [results]);
  const rhythm = useMemo(() => rhythmSegments(results), [results]);

  const onSelect = useCallback(
    (key: string | null) =>
      setHighlight(
        key === null
          ? null
          : inspect
            ? { kind: "mistake", type: key as MistakeType }
            : { kind: "rhythm", type: key as RhythmType },
      ),
    [inspect, setHighlight],
  );

  return (
    <aside
      className={styles.sidebar}
      data-docked={docked}
      aria-label="Breakdown and passage map"
    >
      <StackedBar
        title={inspect ? "Mistake types" : "Rhythm"}
        slots={SLOTS}
        segments={inspect ? mistakes : rhythm}
        emptyLabel={inspect ? "no mistakes" : "no rhythm data"}
        mode={view}
        onSelect={onSelect}
      />
      <span className={styles.divider} aria-hidden="true" />
      <PassageMinimap
        words={words}
        timeline={results.timeline}
        rhythm={results.rhythm.segments}
      />
    </aside>
  );
}
