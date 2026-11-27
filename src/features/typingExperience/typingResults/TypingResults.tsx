import { useState, type ReactNode } from "react";
import resultStyles from "./typing-results.module.css";
import clsx from "clsx";
import { useTypingSessionResults } from "./useTypingResults";
import { SpeedGraph } from "./speed/graph/speedGraph";
import { AccuracyMinimap } from "./visuals/accuracyMinimap";
import { Replay } from "./visuals/replay";
import { formatWhole, formatSeconds } from "../typingUtils/formatters";

interface TypingResultsProps {
  onRetry: () => void;
  onNext: () => void;
}
export type QualityTab = "speed" | "accuracy" | "consistency" | "none";
type DetailTab = Exclude<QualityTab, "none">;

interface HeroTabProps {
  tab: DetailTab;
  activeTab: QualityTab;
  onToggle: (tab: DetailTab) => void;
  className?: string;
  children: ReactNode;
}

function HeroTab({
  tab,
  activeTab,
  onToggle,
  className,
  children,
}: HeroTabProps) {
  const isActive = activeTab === tab;
  return (
    <button
      type="button"
      className={clsx(resultStyles.heroTab, className, {
        [resultStyles.active]: isActive,
      })}
      onClick={() => onToggle(tab)}
    >
      {children}
    </button>
  );
}

function ResultsActions({ onRetry, onNext }: TypingResultsProps) {
  return (
    <div className={resultStyles.actionButtons}>
      <button onMouseDown={(e) => e.preventDefault()} onClick={onRetry}>
        reset
      </button>
      <button onMouseDown={(e) => e.preventDefault()} onClick={onNext}>
        next
      </button>
    </div>
  );
}
export default function TypingResults({ onRetry, onNext }: TypingResultsProps) {
  const [activeTab, setActiveTab] = useState<QualityTab>("none");
  const { results, error } = useTypingSessionResults();

  const toggleTab = (tab: DetailTab) =>
    setActiveTab((current) => (current === tab ? "none" : tab));

  if (!results) {
    return (
      <div className={resultStyles.resultsArea}>
        <div className={resultStyles.resultWrapper}>
          <span className={resultStyles.label}>{error}</span>
        </div>
        <ResultsActions onRetry={onRetry} onNext={onNext} />
      </div>
    );
  }

  return (
    <div className={resultStyles.resultsArea}>
      <div
        className={clsx(resultStyles.resultWrapper, {
          [resultStyles.hasDetails]: activeTab !== "none",
        })}
      >
        <div className={resultStyles.heroRow}>
          <HeroTab tab="speed" activeTab={activeTab} onToggle={toggleTab}>
            <span className={resultStyles.label}>
              {results.speed.visible[0].toUpperCase()}
            </span>
            <span className={resultStyles.value}>
              {formatWhole(
                results.speed.summary[results.speed.visible[0]] ?? 0,
              )}
            </span>
          </HeroTab>

          <HeroTab tab="accuracy" activeTab={activeTab} onToggle={toggleTab}>
            <span className={resultStyles.label}>ACC</span>
            <span className={resultStyles.value}>
              {formatWhole(results.accuracy.standard)}
            </span>
          </HeroTab>

          <HeroTab
            tab="consistency"
            activeTab={activeTab}
            onToggle={toggleTab}
            className={resultStyles.comboTab}
          >
            <div className={resultStyles.subMetric}>
              <span className={resultStyles.label}>Consistency</span>
              <span className={resultStyles.subValue}>
                {0 /* {formatWhole(results.consistency.score)} */}
              </span>
            </div>
            <div className={resultStyles.subMetric}>
              <span className={resultStyles.label}>AFK Time</span>
              <span className={resultStyles.subValue}>
                {0 /* {formatSeconds(results.engagement.afkMs)} */}
              </span>
            </div>
          </HeroTab>
        </div>

        {activeTab !== "none" && (
          <div className={resultStyles.detailsArea}>
            {activeTab === "speed" && <SpeedGraph speed={results.speed} />}
            {activeTab === "accuracy" && (
              <AccuracyMinimap accuracy={results.accuracy} />
            )}
            {activeTab === "consistency" && (
              <Replay frames={results.replay.frames} />
            )}
          </div>
        )}
      </div>

      <ResultsActions onRetry={onRetry} onNext={onNext} />
    </div>
  );
}
