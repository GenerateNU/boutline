"use client";

import CheckOutlined from "@mui/icons-material/CheckOutlined";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import { useId, useState } from "react";

import { Button } from "@/components/primitives/button";
import { IconSwap } from "@/components/primitives/icon-swap";
import { FencerDraftFields } from "@/features/competitor/components/fencer-draft-fields";
import type { EventOption, FencerDraft } from "@/features/competitor/lib/fencer-draft";
import { ratingLabel } from "@/features/competitor/lib/rating-label";

// The parser accepts a row with only a member number, so the name can be blank.
function fencerName({ firstName, lastName, memberNumber }: FencerDraft) {
  const name = [lastName, firstName].filter(Boolean).join(", ");
  if (name) {
    return name;
  }
  return memberNumber ? `Member #${memberNumber}` : "New fencer";
}

interface FencerDraftCardProps {
  fencer: FencerDraft;
  problems: string[];
  // Given only when the fencer's event isn't fixed.
  events?: EventOption[];
  disabled: boolean;
  onChange: (patch: Partial<FencerDraft>) => void;
  onRemove: () => void;
}

function FencerDraftCard({ fencer, problems, events, disabled, onChange, onRemove }: FencerDraftCardProps) {
  const [editing, setEditing] = useState(false);
  const problemsId = useId();
  const name = fencerName(fencer);
  const details = [
    fencer.club || "No club",
    // The draft holds a four-digit year; the label shows two, as in C24.
    fencer.rating && ratingLabel(fencer.rating, fencer.ratingYear === undefined ? undefined : fencer.ratingYear % 100),
    fencer.memberNumber && `#${fencer.memberNumber}`,
  ].filter(Boolean);
  const messages = fencer.error ? [...problems, fencer.error] : problems;

  return (
    <li role="group" aria-label={name} className="flex flex-col gap-3 rounded-md border border-outline p-3">
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="truncate text-sm font-medium text-obsidian">{name}</p>
          <p className="truncate text-xs text-neutral-secondary">{details.join(" · ")}</p>
          {messages.length > 0 ? (
            <div id={problemsId}>
              {messages.map((message) => (
                <p key={message} className="text-xs text-red-dark">
                  {message}
                </p>
              ))}
            </div>
          ) : null}
        </div>
        <Button
          type="button"
          variant="text"
          size="icon"
          disabled={disabled}
          aria-label={editing ? `Done editing ${name}` : `Edit ${name}`}
          onClick={() => setEditing(!editing)}
          className="-my-2 text-neutral-secondary [&_svg]:size-5"
        >
          <IconSwap active={editing} icon={<EditOutlined aria-hidden />} activeIcon={<CheckOutlined aria-hidden />} />
        </Button>
        <Button
          type="button"
          variant="text"
          size="icon"
          disabled={disabled}
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className="-my-2 -mr-2 text-neutral-secondary [&_svg]:size-5"
        >
          <DeleteOutlined aria-hidden />
        </Button>
      </div>
      {editing ? (
        <FencerDraftFields
          fencer={fencer}
          events={events}
          disabled={disabled}
          problemsId={problemsId}
          onChange={onChange}
        />
      ) : null}
    </li>
  );
}

export { FencerDraftCard };
