import type { Mistake } from "../../../context/TypingContext";
import {
  MISTAKE_META,
  visibleCharacter,
} from "../../accuracy/mistakeMeta";
import { markColor, textureClass } from "../textures";
import styles from "./mistake-tooltip.module.css";

interface MistakeRow {
  key: string;
  mistake: Mistake;
  count: number; // > 1 for a collapsed spam streak
}

/** Spam streaks (same key, same place, back to back) collapse into one row. */
function collapse(mistakes: readonly Mistake[]): MistakeRow[] {
  const rows: MistakeRow[] = [];
  for (const mistake of mistakes) {
    const last = rows[rows.length - 1];
    if (
      last &&
      mistake.type === "spam" &&
      last.mistake.type === "spam" &&
      last.mistake.index === mistake.index &&
      last.mistake.typedCharacter === mistake.typedCharacter
    ) {
      last.count++;
    } else {
      rows.push({
        key: `${mistake.elapsedMs}-${mistake.index}-${rows.length}`,
        mistake,
        count: 1,
      });
    }
  }
  return rows;
}

const MAX_ROWS = 6;

interface MistakeTooltipProps {
  heading: string;
  mistakes: readonly Mistake[];
  /** Inspection: the character as it stands in the final text. */
  final?: { expected: string; typed: string | null; fixed: boolean };
}

export function MistakeTooltip({ heading, mistakes, final }: MistakeTooltipProps) {
  const rows = collapse(mistakes);
  const shown = rows.slice(0, MAX_ROWS);
  const hidden = rows.length - shown.length;

  return (
    <div className={styles.tooltip} role="tooltip">
      <div className={styles.heading}>
        <span>{heading}</span>
        <span>
          {mistakes.length === 1 ? "1 mistake" : `${mistakes.length} mistakes`}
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
        {shown.map(({ key, mistake, count }) => {
          const meta = MISTAKE_META[mistake.type];
          return (
            <li key={key} className={styles.row}>
              <span
                className={`${styles.swatch} ${textureClass[meta.texture]}`}
                style={markColor(meta.colorVar)}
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
