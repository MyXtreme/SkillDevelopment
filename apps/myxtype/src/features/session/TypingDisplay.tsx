import ConfigBar from "./config/ConfigBar";
import styles from "./typing-display.module.css";
import TypingText from "./text/TypingText";

export default function TypingDisplay() {
  return (
    <div className={styles.typingDisplay}>
      <ConfigBar />
      <TypingText />
    </div>
  );
}
