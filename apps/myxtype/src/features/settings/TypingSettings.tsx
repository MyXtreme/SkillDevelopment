import { SettingRow, SettingsSection } from "@myx/shell";
import { Select, Toggle } from "@myx/ui";
import { useTypingSettings } from "./useTypingSettings";

/** MyXtype's sections of the shared settings overlay. */
export function TypingSettings() {
  const { text, session, results } = useTypingSettings();

  return (
    <>
      <SettingsSection title="Text">
        <SettingRow name="Font size">
          <Select label="Font size" {...text.fontSize} />
        </SettingRow>
        <SettingRow name="Visible lines">
          <Select label="Visible lines" {...text.visibleLines} />
        </SettingRow>
        <SettingRow name="Caret motion" hint="Instant, a slide on the line, or everywhere">
          <Select label="Caret motion" {...text.caretMotion} />
        </SettingRow>
        <SettingRow
          name="Start-line animation"
          hint="Underlines the first line before you start"
        >
          <Toggle label="Start-line animation" {...text.startLineCue} />
        </SettingRow>
        <SettingRow name="Progress" hint="Time or words left while typing">
          <Select label="Progress" {...text.progress} />
        </SettingRow>
      </SettingsSection>

      <SettingsSection title="Session">
        <SettingRow name="Activity">
          <Select label="Activity" {...session.activity} />
        </SettingRow>
        <SettingRow name="Length">
          <Select label="Length" {...session.length} />
        </SettingRow>
        {session.modifiers.map((modifier) => (
          <SettingRow key={modifier.key} name={modifier.label}>
            <Toggle
              label={modifier.label}
              checked={modifier.checked}
              onChange={modifier.onChange}
            />
          </SettingRow>
        ))}
      </SettingsSection>

      <SettingsSection title="Results">
        <SettingRow
          name="Rolling speed window"
          hint="Changes how rolling speed is computed"
        >
          <Select label="Rolling speed window" {...results.rollingWindow} />
        </SettingRow>
        <SettingRow
          name="Burst speed window"
          hint="Changes how burst speed is computed"
        >
          <Select label="Burst speed window" {...results.burstWindow} />
        </SettingRow>
      </SettingsSection>
    </>
  );
}
