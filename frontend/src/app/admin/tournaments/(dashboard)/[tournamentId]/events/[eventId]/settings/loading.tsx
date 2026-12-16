import { SettingsCardSkeleton } from "../../../_components/settings-card-skeleton";
import { EVENT_SETTINGS_LABELS } from "./_lib/event-settings-labels";

export default function SettingsLoading() {
  return (
    <SettingsCardSkeleton
      title="Event Information"
      fieldLabels={Object.values(EVENT_SETTINGS_LABELS)}
    />
  );
}
