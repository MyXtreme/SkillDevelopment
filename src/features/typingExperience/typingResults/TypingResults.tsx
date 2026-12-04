import resultStyles from "./typing-results.module.css";
import { useTypingSessionResults } from "./useTypingResults";
import { ResultCard } from "./resultCard/ResultCard";
import { ResultSyncProvider } from "./resultCard/ResultSyncContext";

interface TypingResultsProps {
  onRetry: () => void;
  onNext: () => void;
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
  const { results, error } = useTypingSessionResults();

  return (
    <div className={resultStyles.resultsArea}>
      {results ? (
        <ResultSyncProvider>
          <div className={resultStyles.anchor} aria-hidden="true" />
          <ResultCard results={results} />
        </ResultSyncProvider>
      ) : (
        <div className={resultStyles.resultWrapper}>
          <span className={resultStyles.label}>{error}</span>
        </div>
      )}
      <ResultsActions onRetry={onRetry} onNext={onNext} />
    </div>
  );
}
