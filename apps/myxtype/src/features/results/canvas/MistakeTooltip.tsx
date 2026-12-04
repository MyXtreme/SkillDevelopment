import type { Mistake } from "@myx/typing-core";
import { MISTAKE_META, visibleCharacter } from "../presentation/mistakeMeta";
import { cssVar } from "../presentation/cssVar";
import { mistakeCountLabel, mistakeRows } from "../presentation/mistakeRows";
import styles from "./mistake-tooltip.module.css";

const MAX_ROWS = 6;

interface MistakeTooltipProps {
  heading: string;
  mistakes: readonly Mistake[];
  /** Inspection: the character as it stands in the final text. */
  final?: { expected: string; typed: string | null; fixed: boolean };
}

export function MistakeTooltip({ heading, mistakes, final }: MistakeTooltipProps) {
  const { rows, hidden } = mistakeRows(mistakes, MAX_ROWS);

  return (
    <div className={styles.tooltip} role="tooltip">
      <div className={styles.heading}>
        <span>{heading}</span>
        <span>
          {mistakeCountLabel(mistakes.length)}
        </span>
      </div>

      {final && (
        <div className={styles.final}>
          <span className={styles.diffLabel}>expected</span>
          <kbd className={styles.char}>{visibleCharacter(final.expected)}</kbd>
          <span className={styles.diffLabel}>
            {final.fixed ? "fixed" : "typed"}
          </span>
          <kbd className={styles.char}>
            {final.fixed
              ? "✓"
              : visibleCharacter(final.typed ?? "")}
          </kbd>
        </div>
      )}

      <ul className={styles.rows}>
        {rows.map(({ key, mistake, count }) => {
          const meta = MISTAKE_META[mistake.type];
          return (
            <li key={key} className={styles.row}>
              <span
                className={styles.swatch}
                style={cssVar("--c", meta.colorVar)}
                aria-hidden="true"
              />
              <span className={styles.type}>
                {meta.label}
                {mistake.type === "transposed" && " ↔"}
                {count > 1 && <span className={styles.count}> ×{count}</span>}
              </span>
              <span className={styles.diff}>
                <kbd className={styles.char}>
                  {visibleCharacter(mistake.expectedCharacter)}
                </kbd>
                <span className={styles.arrow} aria-label="typed as">
                  →
                </span>
                <kbd className={styles.char}>
                  {visibleCharacter(mistake.typedCharacter)}
                </kbd>
              </span>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && <div className={styles.more}>+{hidden} more</div>}
    </div>
  );
}
