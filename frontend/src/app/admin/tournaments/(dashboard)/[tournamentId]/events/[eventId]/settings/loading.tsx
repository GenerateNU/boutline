import { SettingsCardSkeleton } from "@/features/tournament/components/settings-card-skeleton";
import { EVENT_SETTINGS_LABELS } from "@/features/event/constants";

export default function SettingsLoading() {
  return (
    <SettingsCardSkeleton
      title="Event Information"
      fieldLabels={Object.values(EVENT_SETTINGS_LABELS)}
    />
  );
}
