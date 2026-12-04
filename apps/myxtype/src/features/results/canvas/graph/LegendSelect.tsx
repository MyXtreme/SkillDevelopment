import type { ReactNode } from "react";
import clsx from "clsx";
import { SquarePlus } from "lucide-react";
import { CustomScroller } from "@myx/ui";
import { useLegendSelect, type LegendSelectOptions } from "./useLegendSelect";
import styles from "./legend-select.module.css";

interface LegendSelectProps extends LegendSelectOptions {
  /** Line sample for the current slot. */
  sample?: ReactNode;
  accent?: boolean;
}

/** A legend entry that is also the control choosing what the line shows. */
export function LegendSelect({ sample, accent, ...options }: LegendSelectProps) {
  const { rootRef, buttonRef, listRef, ...select } = useLegendSelect(options);

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={buttonRef}
        type="button"
        {...select.triggerProps}
        className={clsx(styles.trigger, {
          [styles.add]: select.isAdd,
          [styles.accent]: accent,
          [styles.open]: select.open,
        })}
        aria-label={select.triggerLabel}
      >
        {select.isAdd ? (
          <SquarePlus size={16} aria-hidden="true" />
        ) : (
          <>
            {sample}
            <span className={styles.label}>{select.shortLabel}</span>
            <svg
              className={styles.chevron}
              viewBox="0 0 10 6"
              aria-hidden="true"
            >
              <path d="M1 1l4 4 4-4" />
            </svg>
          </>
        )}
      </button>

      {select.open && (
        <div className={styles.list}>
          <CustomScroller ariaLabel="Metrics">
            <ul
              ref={listRef}
              {...select.listProps}
              className={styles.options}
              aria-label={select.listLabel}
            >
              {select.groups.map(({ group, label, options: groupOptions }) => (
                <li key={group} role="presentation">
                  <div className={styles.groupLabel} aria-hidden="true">
                    {label}
                  </div>
                  <ul role="group" aria-label={label} className={styles.group}>
                    {groupOptions.map((option) => (
                      <li
                        key={option.value}
                        {...select.optionProps(option.index)}
                        aria-selected={select.isSelected(option.value)}
                        aria-disabled={option.disabled}
                        className={clsx(styles.option, {
                          [styles.active]: option.index === select.activeIndex,
                          [styles.selected]: select.isSelected(option.value),
                        })}
                      >
                        {option.label}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
              {select.remove && (
                <li
                  {...select.optionProps(select.remove.index)}
                  aria-selected={false}
                  className={clsx(styles.option, styles.remove, {
                    [styles.active]: select.activeIndex === select.remove.index,
                  })}
                >
                  {select.remove.label}
                </li>
              )}
            </ul>
          </CustomScroller>
        </div>
      )}
    </div>
  );
}
