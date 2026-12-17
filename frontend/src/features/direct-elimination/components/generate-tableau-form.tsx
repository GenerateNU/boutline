"use client";

import { Button } from "@/components/primitives/button";
import { ChipGroup, ChipGroupItem } from "@/components/primitives/chip-group";
import { TextField } from "@/components/primitives/text-field";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";

import { useGenerateTableau } from "@/features/direct-elimination/hooks/use-generate-tableau";
import { advancingCount } from "@/features/direct-elimination/lib/advancing-count";

interface GenerateTableauFormProps {
  tournamentId: string;
  eventId: string;
  // Null creates the event's direct elimination before drawing.
  directEliminationId: string | null;
  // The pool stage ranking's places, best first, to preview how many fencers the cut keeps.
  places: number[];
  // Lets a modal around the form refuse to close mid-request.
  onPendingChange?: (pending: boolean) => void;
  onDrawn?: () => void;
}

function GenerateTableauForm({
  tournamentId,
  eventId,
  directEliminationId,
  places,
  onPendingChange,
  onDrawn,
}: GenerateTableauFormProps) {
  const { pending, timedOut, percent, setPercent, advancePercent, validPercent, suggestions, handleSubmit } =
    useGenerateTableau({ tournamentId, eventId, directEliminationId, places, onPendingChange, onDrawn });

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="Advance %"
        name="advance_percent"
        type="number"
        value={percent}
        onChange={(event) => setPercent(event.target.value)}
        min={1}
        max={100}
        required
        supportingText={validPercent && `${advancingCount(places, advancePercent)} of ${places.length} fencers advance`}
      />
      {suggestions.length > 0 && (
        <ChipGroup
          label="Suggested percentages by bracket size"
          value={percent}
          onValueChange={(value) => value && setPercent(value)}
          className="flex-wrap gap-2"
        >
          {suggestions.map(({ size, percent: suggested }) => (
            <ChipGroupItem key={size} value={String(suggested)}>
              {size} fencers · {suggested}%
            </ChipGroupItem>
          ))}
        </ChipGroup>
      )}
      {timedOut && (
        <p role="alert" className="text-sm text-red-dark">
          {REQUEST_TIMEOUT_MESSAGE}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {timedOut ? "Retry" : "Generate Tableau"}
      </Button>
    </form>
  );
}

export { GenerateTableauForm };
