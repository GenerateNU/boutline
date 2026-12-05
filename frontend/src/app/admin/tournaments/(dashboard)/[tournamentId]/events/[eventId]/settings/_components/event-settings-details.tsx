import LockOutlined from "@mui/icons-material/LockOutlined";
import { format, parse } from "date-fns";

import { Card } from "@/components/primitives/card";
import { Text } from "@/components/primitives/text";
import {
  AGE_LABELS,
  GENDER_LABELS,
  RATING_LIMIT_LABELS,
  TYPE_LABELS,
  WEAPON_LABELS,
} from "@/features/event/lib/event-filters";
import { splitStartTime } from "@/features/event/lib/start-time-fields";
import type { TournamentEvent } from "@/features/event/types/event";

import { FORMAT_LABELS } from "../_lib/event-format-labels";

const NOT_SET = "Not set";

function labelOf<T extends string>(labels: Record<T, string>, value: T | null) {
  return value ? labels[value] : NOT_SET;
}

// The referee's view of the Settings tab: the form's values as plain rows, since a
// disabled form reads as broken rather than as view-only.
export function EventSettingsDetails({ event }: { event: TournamentEvent }) {
  const { date, time } = splitStartTime(event.start_time);
  const rows = [
    ["Type of Event", labelOf(TYPE_LABELS, event.type)],
    ["Date", date ? format(date, "MMM d, yyyy") : NOT_SET],
    ["Time", time ? format(parse(time, "HH:mm", new Date()), "h:mm a") : NOT_SET],
    ["Weapon", labelOf(WEAPON_LABELS, event.weapon)],
    ["Gender Mix", labelOf(GENDER_LABELS, event.gender)],
    ["Age Category", labelOf(AGE_LABELS, event.age_category)],
    ["Event Format", FORMAT_LABELS[event.format]],
    ["Rating Level", labelOf(RATING_LIMIT_LABELS, event.rating_limit)],
  ];

  return (
    <Card className="gap-4 rounded-[20px] p-5 font-manrope">
      <Text as="h2" variant="title">
        Event Information
      </Text>
      <dl className="flex flex-col divide-y divide-outline">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-3 text-sm">
            <dt className="text-neutral-secondary">{label}</dt>
            <dd className="text-right font-semibold text-obsidian">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center gap-2 text-neutral-secondary">
        <LockOutlined aria-hidden className="size-4 shrink-0" />
        <Text variant="caption">Only tournament admins can change these settings.</Text>
      </div>
    </Card>
  );
}
