import type { CharState, TypingAnalysis } from "@myx/typing-core";
import { PASSAGE_ID, type PassageWord } from "../../passageModel";
import { MistakeTooltip } from "../MistakeTooltip";
import { PassageText } from "./PassageText";
import { ReplayBar } from "./ReplayBar";
import { useInspectionView } from "./useInspectionView";
import styles from "./inspection-view.module.css";

interface InspectionViewProps {
  results: TypingAnalysis;
  states: readonly CharState[];
  words: readonly PassageWord[];
}

/** The typed passage with every mistake classified, plus a replay. */
export function InspectionView({ results, states, words }: InspectionViewProps) {
  const { wrapRef, scrollRef, ...view } = useInspectionView({
    results,
    states,
    words,
    pulseClass: styles.pulse,
  });

  return (
    <div className={styles.root}>
      <div ref={wrapRef} className={styles.passageWrap}>
        <div
          ref={scrollRef}
          id={PASSAGE_ID}
          className={styles.scroll}
          role="region"
          aria-label="Typed passage. Use arrow keys to move between mistakes."
          tabIndex={-1}
          {...view.passageProps}
        >
          <div className={styles.text}>
            <PassageText
              words={view.words}
              caretIndex={view.caretIndex}
              focusIndex={view.focusIndex}
            />
          </div>
        </div>

        {view.tip && (
          <div
            className={styles.tip}
            data-below={view.tip.below}
            style={{ left: view.tip.left, top: view.tip.top }}
          >
            <MistakeTooltip
              heading={view.tip.heading}
              mistakes={view.tip.mistakes}
              final={view.tip.final}
            />
          </div>
        )}
      </div>

      <ReplayBar player={view.player} />
    </div>
  );
}
