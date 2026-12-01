import { SettingsCardSkeleton } from "../_components/settings-card-skeleton";

const FIELD_LABELS = ["Tournament Name", "Location", "Venue", "Authority", "Date", "Time"];

export default function SettingsLoading() {
  return (
    <SettingsCardSkeleton
      title="Tournament Information"
      fieldLabels={FIELD_LABELS}
    />
  );
}
