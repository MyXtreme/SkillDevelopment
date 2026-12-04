import resultStyles from "./typing-results.module.css";
import { useTypingSessionResults } from "./useTypingResults";
import { ResultCard } from "./resultCard/ResultCard";
import { ResultSyncProvider } from "./resultCard/ResultSyncContext";
import { ResultActions } from "./resultCard/actions/ResultActions";

interface TypingResultsProps {
  onRetry: () => void;
  onNext: () => void;
}

export default function TypingResults({ onRetry, onNext }: TypingResultsProps) {
  const { results, error } = useTypingSessionResults();

  return (
    <div className={resultStyles.resultsArea}>
      {results ? (
        <ResultSyncProvider>
          <ResultCard results={results} onRetry={onRetry} onNext={onNext} />
        </ResultSyncProvider>
      ) : (
        <div className={resultStyles.resultWrapper}>
          <span className={resultStyles.label}>{error}</span>
          <ResultActions onRetry={onRetry} onNext={onNext} />
        </div>
      )}
    </div>
  );
}
