import { SettingsCardSkeleton } from "../_components/settings-card-skeleton";
import { TOURNAMENT_SETTINGS_LABELS } from "./constants";

export default function SettingsLoading() {
  return (
    <SettingsCardSkeleton
      title="Tournament Information"
      fieldLabels={Object.values(TOURNAMENT_SETTINGS_LABELS)}
    />
  );
}
