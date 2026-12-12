import clsx from "clsx";
import { CustomScroller } from "../scroller/CustomScroller";
import type { IndexedOption, SelectValue } from "./selectModel";
import { useSelect, type SelectOptions } from "./useSelect";
import styles from "./select.module.css";

export type SelectProps<T extends SelectValue> = SelectOptions<T>;

/**
 * A borderless value picker: the current choice and a chevron; a click (or
 * ArrowDown) opens the grouped options.
 */
export function Select<T extends SelectValue>(props: SelectProps<T>) {
  const { rootRef, buttonRef, listRef, ...select } = useSelect(props);

  const renderOption = (option: IndexedOption<T>) => (
    <li
      key={option.index}
      {...select.optionProps(option.index)}
      aria-selected={select.isSelected(option.index)}
      aria-disabled={option.disabled}
      className={clsx(styles.option, {
        [styles.active]: option.index === select.activeIndex,
        [styles.selected]: select.isSelected(option.index),
      })}
    >
      {option.label}
    </li>
  );

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={buttonRef}
        type="button"
        {...select.triggerProps}
        className={clsx(styles.trigger, { [styles.open]: select.open })}
        aria-label={select.triggerLabel}
      >
        <span className={styles.value}>{select.currentLabel}</span>
        <svg className={styles.chevron} viewBox="0 0 10 6" aria-hidden="true">
          <path d="M1 1l4 4 4-4" />
        </svg>
      </button>

      {select.open && (
        <div className={styles.list} data-placement={select.placement}>
          <CustomScroller ariaLabel={select.listLabel}>
            <ul
              ref={listRef}
              {...select.listProps}
              className={styles.options}
              aria-label={select.listLabel}
            >
              {select.groups.map((group) =>
                group.label ? (
                  <li key={group.key} role="presentation">
                    <div className={styles.groupLabel} aria-hidden="true">
                      {group.label}
                    </div>
                    <ul
                      role="group"
                      aria-label={group.label}
                      className={styles.group}
                    >
                      {group.options.map(renderOption)}
                    </ul>
                  </li>
                ) : (
                  group.options.map(renderOption)
                ),
              )}
            </ul>
          </CustomScroller>
        </div>
      )}
    </div>
  );
}
