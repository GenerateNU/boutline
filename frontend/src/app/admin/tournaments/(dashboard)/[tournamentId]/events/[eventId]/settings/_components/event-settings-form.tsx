"use client";

import { useMemo } from "react";

import { DateField } from "@/components/primitives/date-field";
import { SelectField } from "@/components/primitives/select-field";
import { TimeField } from "@/components/primitives/time-field";
import {
  AGE_LABELS,
  AGE_OPTIONS,
  GENDER_OPTIONS,
  RATING_LIMIT_LABELS,
  RATING_LIMIT_OPTIONS,
  TYPE_OPTIONS,
  WEAPON_OPTIONS,
} from "@/features/event/lib/event-filters";
import type {
  EventAgeCategory,
  EventGender,
  EventRatingLimit,
  EventType,
  EventWeapon,
  TournamentEvent,
} from "@/features/event/types/event";
import { MAX_FENCERS_PER_POOL, MIN_FENCERS_PER_POOL } from "@/features/pool/lib/pool-limits";
import type { PoolStage } from "@/features/pool-stage/types/pool-stage";

import { SettingsCard } from "../../../../_components/settings-card";
import { useSettingsDraft } from "../../../../_hooks/use-settings-draft";
import { NONE, NONE_OPTION } from "../../../../constants";
import { valuesFrom } from "../_lib/event-settings-values";
import { EVENT_SETTINGS_LABELS } from "../_lib/event-settings-labels";
import { FORMAT_LABELS } from "../_lib/event-format-labels";
import { saveEventSettings } from "../_services/save-event-settings";
import { LabelledButtonGroup } from "./labelled-button-group";

const FORMAT_OPTIONS = Object.entries(FORMAT_LABELS).map(([value, label]) => ({ value, label }));
const POOL_SIZE_OPTIONS = Array.from({ length: MAX_FENCERS_PER_POOL - MIN_FENCERS_PER_POOL + 1 }, (_, i) =>
  String(MIN_FENCERS_PER_POOL + i),
);

const TYPE_CHOICES = [NONE_OPTION, ...TYPE_OPTIONS];
const AGE_CHOICES = [NONE_OPTION, ...AGE_OPTIONS];

function unsetIfNone<T extends string>(choice: string) {
  return (choice === NONE ? "" : choice) as T | "";
}

// A retired value an event still has stays visible in its select, without being offered to others.
function withCurrent<T extends string>(
  options: { value: string; label: string }[],
  labels: Record<T, string>,
  current: T | "",
) {
  return current && !options.some(({ value }) => value === current)
    ? [...options, { value: current, label: labels[current] }]
    : options;
}

interface EventSettingsFormProps {
  event: TournamentEvent;
  poolStage: PoolStage | null;
}

export function EventSettingsForm({ event, poolStage }: EventSettingsFormProps) {
  // The draft resyncs whenever its source changes identity, so a fresh object each render would reset it every render.
  const source = useMemo(() => ({ event, poolStage }), [event, poolStage]);
  const draft = useSettingsDraft({
    source,
    valuesFrom,
    check: (values) =>
      Boolean(values.date) !== Boolean(values.time)
        ? "Pick both a date and a time"
        : undefined,
    submit: (values) => saveEventSettings(values, source),
    savedMessage: "Event updated",
  });
  const { values, change } = draft;
  const poolStageStarted = poolStage !== null && poolStage.status !== "upcoming";

  return (
    <SettingsCard
      title="Event Information"
      draft={draft}
      canManage
      editable={event.status === "upcoming"}
      lockedNote="Events can only be edited before they start."
    >
      <SelectField
        label={EVENT_SETTINGS_LABELS.type}
        options={TYPE_CHOICES}
        value={values.type || NONE}
        onValueChange={(type) =>
          change({ type: unsetIfNone<EventType>(type) })
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <DateField
          label={EVENT_SETTINGS_LABELS.date}
          presentation="modal"
          value={values.date}
          onValueChange={(date) => change({ date })}
        />
        <TimeField
          label={EVENT_SETTINGS_LABELS.time}
          value={values.time}
          onValueChange={(time) => change({ time })}
        />
      </div>
      <LabelledButtonGroup
        label={EVENT_SETTINGS_LABELS.weapon}
        options={WEAPON_OPTIONS}
        value={values.weapon}
        onValueChange={(weapon) => change({ weapon: weapon as EventWeapon })}
      />
      <LabelledButtonGroup
        label={EVENT_SETTINGS_LABELS.gender}
        options={GENDER_OPTIONS}
        value={values.gender}
        onValueChange={(gender) => change({ gender: gender as EventGender })}
      />
      <SelectField
        label={EVENT_SETTINGS_LABELS.ageCategory}
        options={withCurrent(AGE_CHOICES, AGE_LABELS, values.ageCategory)}
        value={values.ageCategory || NONE}
        onValueChange={(ageCategory) =>
          change({ ageCategory: unsetIfNone<EventAgeCategory>(ageCategory) })
        }
      />
      <SelectField
        label={EVENT_SETTINGS_LABELS.format}
        options={FORMAT_OPTIONS}
        value={event.format}
        disabled
      />
      <SelectField
        label={EVENT_SETTINGS_LABELS.ratingLimit}
        options={withCurrent(RATING_LIMIT_OPTIONS, RATING_LIMIT_LABELS, values.ratingLimit)}
        value={values.ratingLimit}
        onValueChange={(ratingLimit) =>
          change({ ratingLimit: ratingLimit as EventRatingLimit })
        }
      />
      <SelectField
        label={EVENT_SETTINGS_LABELS.maxPerPool}
        options={POOL_SIZE_OPTIONS}
        value={String(values.maxPerPool)}
        onValueChange={(maxPerPool) => change({ maxPerPool: Number(maxPerPool) })}
        disabled={poolStageStarted}
      />
    </SettingsCard>
  );
}
