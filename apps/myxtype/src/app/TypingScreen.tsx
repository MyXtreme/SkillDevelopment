import clsx from "clsx";
import TypingDisplay from "../features/session/TypingDisplay";
import TypingResults from "../features/results/TypingResults";
import { useTypingScreen } from "./useTypingScreen";

/** MyXtype's main: the test, then its results in the same place. */
export default function TypingScreen() {
  const { showTest, showResults, immersive, retry, next } = useTypingScreen();
  return (
    <main className="section" id="main">
      {showTest && <TypingDisplay />}
      {showResults && <TypingResults onRetry={retry} onNext={next} />}
      {/* Typing only: the results screen uses this height for the card. */}
      {!showResults && (
        <section
          className={clsx({ "fade-out": immersive })}
          id="bottomer"
        ></section>
      )}
    </main>
  );
}
