import { useId, type ReactNode } from "react";
import clsx from "clsx";
import { ConfigButton } from "./ConfigButton";
import { ACTIVITY_ICONS, MODIFIER_ICONS } from "./configIcons";
import { ClockIcon } from "./icons/ClockIcon";
import { WholeWordIcon } from "./icons/WholeWordIcon";
import { useConfigBar, type ConfigTrigger } from "./useConfigBar";
import styles from "./config-bar.module.css";

const ICON_SIZE = 16;

/**
 * The test settings, read like a sentence: activity │ complete on │
 * modifiers. The centre sits between time and words and never moves:
 * everything left of it opens leftward, everything right of it rightward, so
 * the button under the cursor stays put.
 */
export default function ConfigBar() {
  const { immersive, rootProps, activity, time, words, modifiers } =
    useConfigBar();
  const id = useId();
  const ActivityIcon = ACTIVITY_ICONS[activity.id];

  return (
    <div
      {...rootProps}
      className={clsx(styles.bar, { "fade-out": immersive })}
      role="group"
      aria-label="Test settings"
    >
      <div className={styles.half} data-side="start">
        <Section hint="activity" hintId={`${id}-activity`}>
          <Choices
            id={`${id}-activity-choices`}
            side="start"
            trigger={activity}
            iconFor={(key) => {
              const Icon = ACTIVITY_ICONS[key];
              return <Icon size={ICON_SIZE} aria-hidden />;
            }}
          />
          <ConfigButton
            icon={<ActivityIcon size={ICON_SIZE} aria-hidden />}
            label={activity.label}
            ariaLabel={`Activity: ${activity.label}`}
            on
            expanded={activity.open}
            controls={`${id}-activity-choices`}
            onClick={activity.onToggle}
          />
        </Section>
        <span className={styles.rule} aria-hidden="true" />
        <Section hint="complete on" hintId={`${id}-complete`}>
          <Choices id={`${id}-time-choices`} side="start" trigger={time} />
          <ConfigButton
            icon={<ClockIcon size={ICON_SIZE} />}
            motion="tick"
            label={`Time ${time.value}`}
            ariaLabel={
              time.chosen ? `Time: ${time.value} seconds` : "Time"
            }
            on={time.chosen}
            labelShown={time.chosen}
            expanded={time.open}
            controls={`${id}-time-choices`}
            onClick={time.onToggle}
          />
        </Section>
      </div>

      <div className={styles.half} data-side="end">
        <Section labelledBy={`${id}-complete`}>
          <ConfigButton
            icon={<WholeWordIcon size={ICON_SIZE} />}
            motion="hop"
            label={`Words ${words.value}`}
            ariaLabel={words.chosen ? `Words: ${words.value}` : "Words"}
            on={words.chosen}
            labelShown={words.chosen}
            expanded={words.open}
            controls={`${id}-words-choices`}
            onClick={words.onToggle}
          />
          <Choices id={`${id}-words-choices`} side="end" trigger={words} />
        </Section>
        <span className={styles.rule} aria-hidden="true" />
        <Section hint="modifiers" hintId={`${id}-modifiers`}>
          {modifiers.map((modifier) => {
            const Icon = MODIFIER_ICONS[modifier.key];
            return (
              <ConfigButton
                key={modifier.key}
                icon={<Icon size={ICON_SIZE} aria-hidden />}
                label={modifier.label}
                on={modifier.on}
                labelShown={modifier.on}
                mark
                pressed={modifier.on}
                onClick={modifier.onToggle}
              />
            );
          })}
        </Section>
      </div>
    </div>
  );
}

/** A group of buttons with its small hint in the top-left corner. */
function Section({
  hint,
  hintId,
  labelledBy,
  children,
}: {
  hint?: string;
  hintId?: string;
  /** For the half of a section whose hint sits on the other half. */
  labelledBy?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={styles.section}
      role="group"
      aria-labelledby={labelledBy ?? hintId}
    >
      {hint && (
        <span id={hintId} className={styles.hint}>
          {hint}
        </span>
      )}
      {children}
    </div>
  );
}

/** A trigger's choices, folded away beside it until it is opened. */
function Choices<K extends string | number>({
  id,
  side,
  trigger,
  iconFor,
}: {
  id: string;
  /** Which side of the trigger the row sits on. */
  side: "start" | "end";
  trigger: ConfigTrigger<K>;
  iconFor?: (key: K) => ReactNode;
}) {
  return (
    <span
      id={id}
      className={styles.collapse}
      data-open={trigger.open}
      inert={!trigger.open}
    >
      <span className={styles.collapseInner}>
        <span className={styles.choices} data-side={side}>
          {trigger.choices.map((choice) => (
            <ConfigButton
              key={choice.key}
              icon={iconFor?.(choice.key)}
              label={choice.label}
              on={choice.current}
              pressed={choice.current}
              onClick={choice.onSelect}
            />
          ))}
        </span>
      </span>
    </span>
  );
}
