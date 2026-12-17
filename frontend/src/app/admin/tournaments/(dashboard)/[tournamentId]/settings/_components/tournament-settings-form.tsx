"use client";

import { DateField } from "@/components/primitives/date-field";
import { SelectField } from "@/components/primitives/select-field";
import { TextField } from "@/components/primitives/text-field";
import { TimeField } from "@/components/primitives/time-field";
import { SANCTIONING_AUTHORITY_OPTIONS } from "@/features/tournament/lib/sanctioning-authorities";
import { updateTournament } from "@/features/tournament/services/update-tournament";
import type { Tournament } from "@/features/tournament/types/tournament";

import { SettingsCard } from "../../_components/settings-card";
import { useSettingsDraft } from "../../_hooks/use-settings-draft";
import { NONE, NONE_OPTION } from "../../constants";
import { problemWith, updateFrom, valuesFrom } from "../_lib/tournament-settings-values";
import { TOURNAMENT_SETTINGS_LABELS } from "../_lib/tournament-settings-labels";

const AUTHORITY_CHOICES = [NONE_OPTION, ...SANCTIONING_AUTHORITY_OPTIONS];

interface TournamentSettingsFormProps {
  tournament: Tournament;
  canManage: boolean;
}

export function TournamentSettingsForm({ tournament, canManage }: TournamentSettingsFormProps) {
  const draft = useSettingsDraft({
    source: tournament,
    valuesFrom,
    check: problemWith,
    submit: (values) => updateTournament(tournament.id, updateFrom(values)),
    savedMessage: "Tournament updated",
  });
  const { values, change } = draft;

  return (
    <SettingsCard
      title="Tournament Information"
      draft={draft}
      canManage={canManage}
      editable={tournament.status !== "ended"}
      lockedNote="Tournaments can't be edited once they end."
    >
      <TextField
        label={TOURNAMENT_SETTINGS_LABELS.name}
        required
        value={values.name}
        onChange={(input) => change({ name: input.target.value })}
      />
      <TextField
        label={TOURNAMENT_SETTINGS_LABELS.location}
        value={values.location}
        onChange={(input) => change({ location: input.target.value })}
      />
      <TextField
        label={TOURNAMENT_SETTINGS_LABELS.venue}
        value={values.venue}
        onChange={(input) => change({ venue: input.target.value })}
      />
      <SelectField
        label={TOURNAMENT_SETTINGS_LABELS.authority}
        options={AUTHORITY_CHOICES}
        value={values.authority || NONE}
        onValueChange={(authority) => change({ authority: authority === NONE ? "" : authority })}
      />
      <div className="grid grid-cols-2 gap-3">
        <DateField
          label={TOURNAMENT_SETTINGS_LABELS.date}
          presentation="modal"
          value={values.date}
          onValueChange={(date) => change({ date })}
        />
        <TimeField label={TOURNAMENT_SETTINGS_LABELS.time} value={values.time} onValueChange={(time) => change({ time })} />
      </div>
    </SettingsCard>
  );
}
