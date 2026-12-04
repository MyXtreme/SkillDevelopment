import type { TypingAnalysis } from "@myx/typing-core";
import { formatShare, formatTenths } from "@myx/utils";
import { MISTAKE_META } from "../presentation/mistakeMeta";
import { RHYTHM_META, RHYTHM_TYPES_IN_ORDER } from "../presentation/rhythmMeta";
import type { BarSegment } from "./stackedBarLayout";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/** The mistake types as bar segments; a spam streak counts once. */
export function mistakeSegments(results: TypingAnalysis): BarSegment[] {
  return results.accuracy.breakdown.tallies.map((tally) => {
    const meta = MISTAKE_META[tally.type];
    return {
      key: tally.type,
      share: tally.share,
      colorVar: meta.colorVar,
      label: meta.label,
      count:
        tally.type === "spam"
          ? `${plural(tally.units, "streak")} · ${tally.events} keys`
          : String(tally.units),
      percent: formatShare(tally.share),
    };
  });
}

/** The rhythm types as bar segments, by share of the test's time. */
export function rhythmSegments(results: TypingAnalysis): BarSegment[] {
  const { shareByType, totalMs } = results.rhythm;
  return RHYTHM_TYPES_IN_ORDER.filter((type) => shareByType[type] > 0).map(
    (type) => {
      const meta = RHYTHM_META[type];
      return {
        key: type,
        share: shareByType[type],
        colorVar: meta.colorVar,
        label: meta.label,
        count: formatTenths(shareByType[type] * totalMs),
        percent: formatShare(shareByType[type]),
      };
    },
  );
}
