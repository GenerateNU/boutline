import { SettingsCardSkeleton } from "@/features/tournament/components/settings-card-skeleton";
import { TOURNAMENT_SETTINGS_LABELS } from "@/features/tournament/constants";

export default function SettingsLoading() {
  return (
    <SettingsCardSkeleton
      title="Tournament Information"
      fieldLabels={Object.values(TOURNAMENT_SETTINGS_LABELS)}
    />
  );
}
