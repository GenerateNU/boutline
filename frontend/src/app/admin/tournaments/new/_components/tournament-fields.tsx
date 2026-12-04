"use client";

import { useId } from "react";

import { Button } from "@/components/primitives/button";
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
  RequiredTournamentTextField,
} from "../tournament-draft-helpers";
import { AUTHORITIES } from "../tournament-request-helpers";

interface TournamentFieldsProps {
  draft: TournamentDraft;
  onField: (field: RequiredTournamentTextField, value: string) => void;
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

  function pickLocation(id: string) {
    const picked = location.pick(id);
    if (!picked) {
      return;
    }
    onLocation({
      // The locality reads better than the provider's full one-line address,
      // but a result with no locality has nothing else to show.
      label: picked.locality
        ? [picked.locality, picked.state_code].filter(Boolean).join(", ")
        : picked.label,
      latitude: picked.latitude,
      longitude: picked.longitude,
      city: picked.locality,
      state_code: picked.state_code,
    });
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
      {/* LocationField has no aria-invalid prop of its own; "location" still
          joins the invalid set below so the form's summary error covers it. */}
      <div className="flex flex-col gap-1">
        <LocationField
          query={location.query}
          suggestions={location.suggestions}
          failed={location.failed}
          loading={location.loading}
          selected={draft.location?.label ?? ""}
          onChange={location.change}
          onPick={pickLocation}
        />
        {draft.location ? (
          <p className="flex items-center gap-2 text-xs text-neutral-secondary">
            {draft.location.label}
            <Button
              type="button"
              variant={null}
              size={null}
              className="underline underline-offset-2"
              onClick={() => onLocation(null)}
            >
              Clear
            </Button>
          </p>
        ) : null}
      </div>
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
