"use client";

import AddOutlined from "@mui/icons-material/AddOutlined";
import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Chip } from "@/components/primitives/chip";
import { Text } from "@/components/primitives/text";

import type { PickedFencer } from "@/features/pool/types/picked-fencer";
import { PoolFencerPicker } from "./pool-fencer-picker";

interface PoolFencerFieldProps {
  fencers: PickedFencer[];
  onChange: (fencers: PickedFencer[]) => void;
  tournamentId: string;
  eventId: string;
  excludedIds: string[];
}

function PoolFencerField({ fencers, onChange, tournamentId, eventId, excludedIds }: PoolFencerFieldProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <Text>Fencers</Text>
      <div className="flex flex-wrap gap-x-3 gap-y-2">
        {fencers.map(({ id, name }) => (
          <Chip
            key={id}
            onDismiss={() => onChange(fencers.filter((fencer) => fencer.id !== id))}
            dismissLabel={`Remove ${name}`}
            className="gap-2.5 rounded-full border-transparent bg-blue-lighter px-2 font-normal text-blue-dark shadow-none hover:bg-blue-light"
          >
            {name}
          </Chip>
        ))}
        <Button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="h-auto gap-0.5 rounded-full bg-blue-dark px-2 py-1 text-xs text-blue-lightest shadow-none [&_svg]:size-3.5"
        >
          <AddOutlined aria-hidden />
          Add fencer
        </Button>
      </div>
      {pickerOpen && (
        <PoolFencerPicker
          onOpenChange={setPickerOpen}
          tournamentId={tournamentId}
          eventId={eventId}
          excludedIds={excludedIds}
          selected={fencers}
          onConfirm={onChange}
        />
      )}
    </div>
  );
}

export { PoolFencerField };
