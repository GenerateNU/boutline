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
import type { TournamentEvent } from "@/features/event/types/event";
import { splitUtcStartTime } from "@/lib/start-time-fields";
import type { PoolStage } from "@/features/pool-stage/types/pool-stage";

import { EVENT_SETTINGS_LABELS } from "../_lib/event-settings-labels";
import { poolSizeOf } from "../_lib/event-settings-values";
import { FORMAT_LABELS } from "../_lib/event-format-labels";

const NOT_SET = "Not set";

function labelOf<T extends string>(labels: Record<T, string>, value: T | null) {
  return value ? labels[value] : NOT_SET;
}

// The referee's view of the Settings tab: the form's values as plain rows, since a
// disabled form reads as broken rather than as view-only.
export function EventSettingsDetails({ event, poolStage }: { event: TournamentEvent; poolStage: PoolStage | null }) {
  const { date, time } = splitUtcStartTime(event.start_time);
  const rows = [
    [EVENT_SETTINGS_LABELS.type, labelOf(TYPE_LABELS, event.type)],
    [EVENT_SETTINGS_LABELS.date, date ? format(date, "MMM d, yyyy") : NOT_SET],
    [EVENT_SETTINGS_LABELS.time, time ? format(parse(time, "HH:mm", new Date()), "h:mm a") : NOT_SET],
    [EVENT_SETTINGS_LABELS.weapon, labelOf(WEAPON_LABELS, event.weapon)],
    [EVENT_SETTINGS_LABELS.gender, labelOf(GENDER_LABELS, event.gender)],
    [EVENT_SETTINGS_LABELS.ageCategory, labelOf(AGE_LABELS, event.age_category)],
    [EVENT_SETTINGS_LABELS.format, FORMAT_LABELS[event.format]],
    [EVENT_SETTINGS_LABELS.ratingLimit, labelOf(RATING_LIMIT_LABELS, event.rating_limit)],
    [EVENT_SETTINGS_LABELS.maxPerPool, String(poolSizeOf(poolStage))],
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
