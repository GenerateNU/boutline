import { SettingsCardSkeleton } from "../../../_components/settings-card-skeleton";

const FIELD_LABELS = [
  "Type of Event",
  "Date",
  "Time",
  "Weapon",
  "Gender Mix",
  "Age Category",
  "Event Format",
  "Rating Level",
];

export default function SettingsLoading() {
  return (
    <SettingsCardSkeleton
      title="Event Information"
      fieldLabels={FIELD_LABELS}
    />
  );
}
