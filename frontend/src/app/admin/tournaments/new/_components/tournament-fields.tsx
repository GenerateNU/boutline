"use client";

import { useId } from "react";

import { DateField } from "@/components/primitives/date-field";
import { SelectField } from "@/components/primitives/select-field";
import { TextField } from "@/components/primitives/text-field";
import { TimeField } from "@/components/primitives/time-field";
import { LocationField } from "@/features/location/components/location-field";
import { useLocationSearch } from "@/features/location/hooks/use-location-search";
import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";

import { DraftLocation, TournamentDraft } from "../_types/tournament-draft";
import {
  missingTournamentFields,
  RequiredTournamentField,
  TournamentTextField,
} from "../tournament-draft-helpers";
import { AUTHORITIES } from "../tournament-request-helpers";

interface TournamentFieldsProps {
  draft: TournamentDraft;
  onField: (field: TournamentTextField, value: string) => void;
  onLocation: (location: DraftLocation | null) => void;
  // True once Continue has failed, so empty fields stay marked from then on.
  attempted: boolean;
}

function TournamentFields({ draft, onField, onLocation, attempted }: TournamentFieldsProps) {
  const location = useLocationSearch();
  // Recomputed from the draft, so a field turns back to normal once it's filled.
  const invalid = new Set<RequiredTournamentField>(attempted ? missingTournamentFields(draft) : []);
  const errorId = useId();

  // Marks an empty field and points it at the error, so a screen reader reads why.
  function invalidProps(field: RequiredTournamentField) {
    return invalid.has(field) ? { "aria-invalid": true, "aria-describedby": errorId } : {};
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <TextField
        label="Name of Tournament"
        placeholder="ex. Boston Boutline Open"
        value={draft.name}
        {...invalidProps("name")}
        onChange={(change) => onField("name", change.target.value)}
        required
      />
      <div {...invalidProps("location")}>
        <LocationField
          label="Location"
          query={location.query}
          suggestions={location.suggestions}
          failed={location.failed}
          loading={location.loading}
          selected={draft.location?.label ?? ""}
          onChange={location.change}
          onPick={(id) => {
            const picked = location.pick(id);
            if (picked) {
              onLocation({
                label: picked.label,
                locality: picked.locality,
                state_code: picked.state_code,
                latitude: picked.latitude,
                longitude: picked.longitude,
              });
            }
          }}
        />
        {draft.location && (
          <p className="text-xs font-medium text-neutral-secondary">{draft.location.label}</p>
        )}
      </div>
      {/* The organiser's own label, pre-filled from the picked address and
          editable: an address in Roxbury Crossing may be called "Boston". */}
      <TextField
        label="City"
        placeholder="Boston"
        value={draft.city}
        {...invalidProps("city")}
        onChange={(change) => onField("city", change.target.value)}
        required
      />
      <TextField
        label="Venue"
        placeholder="ex. Matthews Center"
        value={draft.venue}
        {...invalidProps("venue")}
        onChange={(change) => onField("venue", change.target.value)}
        required
      />
      <div className="grid grid-cols-2 gap-3">
        <DateField
          label="Date"
          value={parseDateParam(draft.date)}
          {...invalidProps("date")}
          onValueChange={(date) => onField("date", formatDateParam(date))}
          required
        />
        <TimeField
          label="Time"
          value={draft.time}
          {...invalidProps("time")}
          onValueChange={(time) => onField("time", time)}
          required
        />
      </div>
      <SelectField
        label="Authority"
        options={AUTHORITIES}
        value={draft.authority}
        {...invalidProps("authority")}
        onValueChange={(authority) => onField("authority", authority)}
        required
      />

      {invalid.size > 0 ? (
        <p id={errorId} role="alert" className="text-xs text-red-dark">
          Fill in the highlighted fields to create the tournament.
        </p>
      ) : null}
    </div>
  );
}

export { TournamentFields };
