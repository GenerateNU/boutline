"use client";

import CloseOutlined from "@mui/icons-material/CloseOutlined";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { DateField } from "@/components/primitives/date-field";
import { SelectField } from "@/components/primitives/select-field";
import { Text } from "@/components/primitives/text";
import { TimeField } from "@/components/primitives/time-field";
import { useToast } from "@/components/primitives/toast";
import {
  AGE_LABELS,
  AGE_OPTIONS,
  GENDER_OPTIONS,
  RATING_LIMIT_LABELS,
  RATING_LIMIT_OPTIONS,
  TYPE_OPTIONS,
  WEAPON_OPTIONS,
} from "@/features/event/lib/event-filters";
import { updateEvent } from "@/features/event/services/updateEvent";
import type {
  EventAgeCategory,
  EventGender,
  EventRatingLimit,
  EventType,
  EventWeapon,
  TournamentEvent,
} from "@/features/event/types/event";
import { errorMessage } from "@/utils/error-message";

import { EMD_FORM_FIELDS } from "../../constants";
import {
  type EventSettingsValues,
  updateFrom,
  valuesFrom,
} from "../_lib/event-settings-values";
import { LabelledButtonGroup } from "./labelled-button-group";

const FORMAT_OPTIONS = [
  {
    value: "pool_then_direct_elimination",
    label: "Pools into Direct Elimination",
  },
];

const NONE = "none";
const NONE_OPTION = { value: NONE, label: "None" };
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
  canManage: boolean;
}

export function EventSettingsForm({
  event,
  canManage,
}: EventSettingsFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(() => valuesFrom(event));
  const [syncedEvent, setSyncedEvent] = useState(event);
  const editable = event.status === "upcoming";

  // router.refresh() keeps client state, so pick up a refreshed event here unless a draft is open.
  if (event !== syncedEvent && !editing) {
    setSyncedEvent(event);
    setValues(valuesFrom(event));
  }

  function change(patch: Partial<EventSettingsValues>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  function cancel() {
    setValues(valuesFrom(event));
    setEditing(false);
  }

  function save() {
    if (Boolean(values.date) !== Boolean(values.time)) {
      toast({ description: "Pick both a date and a time" });
      return;
    }
    startTransition(async () => {
      try {
        await updateEvent(event.id, updateFrom(values, event));
        toast({ description: "Event updated" });
        setEditing(false);
        router.refresh();
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return (
    <Card className="gap-4 rounded-[20px] p-5 font-manrope">
      <div className="flex items-center justify-between gap-2">
        <Text as="h2" variant="title">
          Event Information
        </Text>
        {editing && (
          <Button
            variant="text"
            size="icon"
            aria-label="Cancel editing"
            onClick={cancel}
            disabled={pending}
          >
            <CloseOutlined aria-hidden />
          </Button>
        )}
      </div>

      <fieldset
        disabled={!editing || pending}
        className={`min-w-0 ${EMD_FORM_FIELDS}`}
      >
        <SelectField
          label="Type of Event"
          options={TYPE_CHOICES}
          value={values.type || NONE}
          onValueChange={(type) =>
            change({ type: unsetIfNone<EventType>(type) })
          }
        />
        <div className="grid grid-cols-2 gap-3">
          <DateField
            label="Date"
            presentation="modal"
            value={values.date}
            onValueChange={(date) => change({ date })}
          />
          <TimeField
            label="Time"
            value={values.time}
            onValueChange={(time) => change({ time })}
          />
        </div>
        <LabelledButtonGroup
          label="Weapon"
          options={WEAPON_OPTIONS}
          value={values.weapon}
          onValueChange={(weapon) => change({ weapon: weapon as EventWeapon })}
        />
        <LabelledButtonGroup
          label="Gender Mix"
          options={GENDER_OPTIONS}
          value={values.gender}
          onValueChange={(gender) => change({ gender: gender as EventGender })}
        />
        <SelectField
          label="Age Category"
          options={withCurrent(AGE_CHOICES, AGE_LABELS, values.ageCategory)}
          value={values.ageCategory || NONE}
          onValueChange={(ageCategory) =>
            change({ ageCategory: unsetIfNone<EventAgeCategory>(ageCategory) })
          }
        />
        <SelectField
          label="Event Format"
          options={FORMAT_OPTIONS}
          value={event.format}
          disabled
        />
        <SelectField
          label="Rating Level"
          options={withCurrent(RATING_LIMIT_OPTIONS, RATING_LIMIT_LABELS, values.ratingLimit)}
          value={values.ratingLimit}
          onValueChange={(ratingLimit) =>
            change({ ratingLimit: ratingLimit as EventRatingLimit })
          }
        />
      </fieldset>

      {canManage && (
        <>
          <Button
            className="w-full"
            onClick={editing ? save : () => setEditing(true)}
            disabled={editing ? pending : !editable}
          >
            {editing ? "Save" : "Edit"}
          </Button>
          {!editable && (
            <Text variant="caption">
              Events can only be edited before they start.
            </Text>
          )}
        </>
      )}
    </Card>
  );
}
