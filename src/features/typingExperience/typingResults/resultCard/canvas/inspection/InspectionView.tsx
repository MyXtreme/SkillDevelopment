import {
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { TypingAnalysis } from "../../../analyzer";
import type { CharState } from "../../../accuracy/accuracyAnalyzer";
import { buildMistakeBreakdown } from "../../../accuracy/mistakeBreakdown";
import { formatTime } from "../../../../typingUtils/formatters";
import {
  buildPassageWords,
  statesAtFrame,
  type PassageChar,
  type PassageWord,
  PASSAGE_ID,
} from "../../passageModel";
import { useResultActions } from "../../ResultSyncContext";
import { MistakeTooltip } from "../MistakeTooltip";
import { PassageText } from "./PassageText";
import { ReplayBar } from "./ReplayBar";
import { usePassageLayout } from "./usePassageLayout";
import { useReplayPlayer } from "./useReplayPlayer";
import styles from "./inspection-view.module.css";

const TIP_HALF_WIDTH = 130;
const TIP_ROOM = 140;

interface ActiveMark {
  index: number;
  left: number; // tooltip center, kept inside the passage
  top: number; // tooltip anchor
  below: boolean; // no room above the character
}

interface InspectionViewProps {
  results: TypingAnalysis;
  states: readonly CharState[];
  words: readonly PassageWord[];
}

/** The typed passage with every mistake classified, plus a replay. */
export function InspectionView({ results, states, words }: InspectionViewProps) {
  const { setView } = useResultActions();
  const { breakdown, mistakes } = results.accuracy;
  const frames = results.replay.frames;
  const player = useReplayPlayer(frames);

  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<ActiveMark | null>(null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);

  // While replaying: the passage as it stood, with only the mistakes made
  // so far, laid out on the final text so nothing reflows.
  const frame = player.engaged ? frames[player.frameIndex] : undefined;
  const frameElapsed = frame?.elapsedMs ?? 0;
  const replayWords = useMemo(() => {
    if (!player.engaged) return null;
    const soFar = buildMistakeBreakdown(
      mistakes.filter((mistake) => mistake.elapsedMs <= frameElapsed),
    );
    return buildPassageWords(statesAtFrame(states, frame?.text ?? ""), soFar);
  }, [player.engaged, mistakes, frameElapsed, states, frame]);

  const shownWords = replayWords ?? words;
  const caretIndex = player.engaged ? (frame?.cursorIndex ?? 0) : null;

  const charsByIndex = useMemo(() => {
    const map = new Map<number, PassageChar>();
    for (const word of shownWords) {
      for (const char of word.chars) map.set(char.index, char);
    }
    return map;
  }, [shownWords]);

  const firstMark = useMemo(() => {
    for (const word of shownWords) {
      for (const char of word.chars) {
        if (char.mark.kind === "uncorrected" || char.mark.kind === "corrected") {
          return char.index;
        }
      }
    }
    return null;
  }, [shownWords]);

  const { onScroll } = usePassageLayout(scrollRef, {
    pulseClass: styles.pulse,
    caretIndex,
  });

  const showFor = (element: HTMLElement | null) => {
    const mark = element?.closest<HTMLElement>("[data-mark]");
    const wrap = wrapRef.current;
    if (!mark || !wrap) {
      setActive(null);
      return;
    }
    const box = wrap.getBoundingClientRect();
    const rect = mark.getBoundingClientRect();
    const top = rect.top - box.top;
    const bottom = rect.bottom - box.top;
    const below = top < TIP_ROOM && bottom < box.height - TIP_ROOM;
    setActive({
      index: Number(mark.dataset.index),
      left: Math.min(
        Math.max(rect.left + rect.width / 2 - box.left, TIP_HALF_WIDTH),
        box.width - TIP_HALF_WIDTH,
      ),
      top: below ? bottom + 8 : top - 8,
      below,
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const target = event.target as HTMLElement;
    if (!target.dataset.mark) return;
    const marks = Array.from(
      scrollRef.current?.querySelectorAll<HTMLElement>("[data-mark]") ?? [],
    );
    const at = marks.indexOf(target);
    const next = marks[at + (event.key === "ArrowRight" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    setFocusIndex(Number(next.dataset.index));
    next.focus();
  };

  const activeChar = active ? charsByIndex.get(active.index) : undefined;
  const activeMistakes = active
    ? (breakdown.mistakesByIndex.get(active.index) ?? [])
    : [];

  return (
    <div className={styles.root}>
      <div className={styles.head}>
        <span className={styles.title}>passage</span>
        <span className={styles.key}>
          <span className={styles.keyUncorrected}>underlined</span> left in
          <span className={styles.keyCorrected}>faint</span> fixed
        </span>
        <button
          type="button"
          className={styles.back}
          onClick={() => setView("graph")}
        >
          <svg viewBox="0 0 10 10" aria-hidden="true">
            <path d="M6.5 1.5 3 5l3.5 3.5" />
          </svg>
          Back to graph
        </button>
      </div>

      <div ref={wrapRef} className={styles.passageWrap}>
        <div
          ref={scrollRef}
          id={PASSAGE_ID}
          className={styles.scroll}
          role="region"
          aria-label="Typed passage. Use arrow keys to move between mistakes."
          tabIndex={-1}
          onScroll={() => {
            onScroll();
            setActive(null);
          }}
          onPointerOver={(event: PointerEvent<HTMLDivElement>) =>
            showFor(event.target as HTMLElement)
          }
          onPointerLeave={() => setActive(null)}
          onFocus={(event: FocusEvent<HTMLDivElement>) =>
            showFor(event.target as HTMLElement)
          }
          onBlur={() => setActive(null)}
          onKeyDown={onKeyDown}
        >
          <div className={styles.text}>
            <PassageText
              words={shownWords}
              caretIndex={caretIndex}
              focusIndex={focusIndex ?? firstMark}
            />
          </div>
        </div>

        {active && activeChar && activeMistakes.length > 0 && (
          <div
            className={styles.tip}
            data-below={active.below}
            style={{ left: active.left, top: active.top }}
          >
            <MistakeTooltip
              heading={formatTime(activeMistakes[0].elapsedMs / 1000)}
              mistakes={activeMistakes}
              final={{
                expected: activeChar.expected,
                typed: activeChar.typed,
                fixed: activeChar.mark.kind === "corrected",
              }}
            />
          </div>
        )}
      </div>

      <ReplayBar player={player} />
    </div>
  );
}
