import { Select } from "@myx/ui";
import { SettingRow } from "./SettingRow";
import { SettingsSection } from "./SettingsSection";
import { useGeneralSettings } from "./useGeneralSettings";

/** The shared section: preferences that follow the user across apps. */
export function GeneralSettings() {
  const { theme } = useGeneralSettings();
  return (
    <SettingsSection title="General">
      <SettingRow name="Theme">
        <Select label="Theme" {...theme} />
      </SettingRow>
    </SettingsSection>
  );
}
