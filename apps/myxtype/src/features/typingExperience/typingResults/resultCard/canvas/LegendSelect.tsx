import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import clsx from "clsx";
import { SquarePlus } from "lucide-react";
import { CustomScroller } from "@myx/ui";
import { LineSample } from "../../speed/graph/speedGraph";
import type { PlannedLine } from "../../speed/graph/speedGraphModel";
import {
  SPEED_METRIC_IDS,
  type SpeedMetricId,
} from "@myx/typing-core";
import {
  SPEED_METRIC_DISPLAY,
  speedMetricShortLabel,
  type SpeedMetricGroup,
} from "../../presentation/speedMetricLabels";
import styles from "./legend-select.module.css";

const GROUP_LABELS: Record<SpeedMetricGroup, string> = {
  primary: "Primary",
  granular: "Granular",
  momentary: "Momentary",
};
const GROUPS: SpeedMetricGroup[] = ["primary", "granular", "momentary"];
const REMOVE = "__remove__";

type OptionValue = SpeedMetricId | typeof REMOVE;
interface Option {
  value: OptionValue;
  label: string;
  disabled: boolean;
}

interface LegendSelectProps {
  /** null: the trailing "add a line" control. */
  value: SpeedMetricId | null;
  /** Ids plotted in the other slots. */
  taken: readonly SpeedMetricId[];
  canRemove: boolean;
  onSelect: (id: SpeedMetricId) => void;
  onRemove?: () => void;
  /** Line sample for the current slot. */
  sample?: ReactNode;
  accent?: boolean;
}

/** Legend swatch: a touch heavier than the plotted line so the color
    reads at this small size. */
export function LegendSample({ line }: { line: PlannedLine }) {
  return <LineSample line={line} strokeWidth={line.strokeWidth + 0.5} />;
}

/** A legend entry that is also the control choosing what the line shows. */
export function LegendSelect({
  value,
  taken,
  canRemove,
  onSelect,
  onRemove,
  sample,
  accent,
}: LegendSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const groups = GROUPS.map((group) => ({
    group,
    options: SPEED_METRIC_IDS.filter(
      (id) => SPEED_METRIC_DISPLAY[id].group === group,
    ).map<Option>((id) => ({
      value: id,
      label: SPEED_METRIC_DISPLAY[id].label,
      disabled: taken.includes(id),
    })),
  }));
  const options: Option[] = groups.flatMap((g) => g.options);
  if (value !== null && canRemove) {
    options.push({ value: REMOVE, label: "Remove line", disabled: false });
  }
  const optionId = (index: number) => `${listId}-o${index}`;

  const openList = () => {
    const current = options.findIndex((o) => o.value === value);
    setActiveIndex(
      current >= 0 ? current : options.findIndex((o) => !o.disabled),
    );
    setOpen(true);
  };

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const choose = (option: Option) => {
    if (option.disabled) return;
    if (option.value === REMOVE) onRemove?.();
    else if (option.value !== value) onSelect(option.value);
    close(true);
  };

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document
      .getElementById(optionId(activeIndex))
      ?.scrollIntoView({ block: "nearest" });
  });

  const move = (step: 1 | -1) => {
    let next = activeIndex;
    for (let i = 0; i < options.length; i++) {
      next = (next + step + options.length) % options.length;
      if (!options[next].disabled) break;
    }
    setActiveIndex(next);
  };

  const onListKeyDown = (event: KeyboardEvent) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        move(-1);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(options.findIndex((o) => !o.disabled));
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(options[activeIndex]);
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
    }
  };

  const label = value ? SPEED_METRIC_DISPLAY[value].label : "Add line";
  let flatIndex = 0;

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={buttonRef}
        type="button"
        className={clsx(styles.trigger, {
          [styles.add]: value === null,
          [styles.accent]: accent,
          [styles.open]: open,
        })}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={value ? `Line: ${label}. Change metric` : "Add a line"}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => (open ? close(true) : openList())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            openList();
          }
        }}
      >
        {value === null ? (
          <SquarePlus size={16} aria-hidden="true" />
        ) : (
          <>
            {sample}
            <span className={styles.label}>{speedMetricShortLabel(value)}</span>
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

      {open && (
        <div className={styles.list}>
          <CustomScroller ariaLabel="Metrics">
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={-1}
              className={styles.options}
              aria-label={value ? `Metric for ${label}` : "Metric to add"}
              aria-activedescendant={optionId(activeIndex)}
              onKeyDown={onListKeyDown}
            >
              {groups.map(({ group, options: groupOptions }) => (
                <li key={group} role="presentation">
                  <div className={styles.groupLabel} aria-hidden="true">
                    {GROUP_LABELS[group]}
                  </div>
                  <ul
                    role="group"
                    aria-label={GROUP_LABELS[group]}
                    className={styles.group}
                  >
                    {groupOptions.map((option) => {
                      const index = flatIndex++;
                      return (
                        <li
                          key={option.value}
                          id={optionId(index)}
                          role="option"
                          aria-selected={option.value === value}
                          aria-disabled={option.disabled}
                          className={clsx(styles.option, {
                            [styles.active]: index === activeIndex,
                            [styles.selected]: option.value === value,
                          })}
                          onPointerEnter={() =>
                            !option.disabled && setActiveIndex(index)
                          }
                          onClick={() => choose(option)}
                        >
                          {option.label}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
              {value !== null && canRemove && (
                <li
                  id={optionId(options.length - 1)}
                  role="option"
                  aria-selected={false}
                  className={clsx(styles.option, styles.remove, {
                    [styles.active]: activeIndex === options.length - 1,
                  })}
                  onPointerEnter={() => setActiveIndex(options.length - 1)}
                  onClick={() => choose(options[options.length - 1])}
                >
                  Remove line
                </li>
              )}
            </ul>
          </CustomScroller>
        </div>
      )}
    </div>
  );
}
