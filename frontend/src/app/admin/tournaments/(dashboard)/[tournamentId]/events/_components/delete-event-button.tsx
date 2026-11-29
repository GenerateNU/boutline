"use client";

import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import { useRef, useState } from "react";

import { Button } from "@/components/primitives/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/primitives/tooltip";

const HINT_MS = 3_000;

interface DeleteEventButtonProps {
  eventName: string;
  // The backend only deletes events that haven't started.
  deletable: boolean;
  onDelete: () => void;
}

function DeleteEventButton({ eventName, deletable, onDelete }: DeleteEventButtonProps) {
  const [hintOpen, setHintOpen] = useState(false);
  const hideHint = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Touch screens have no hover, so a tap holds the hint open for a few seconds instead.
  function showHint(event: React.MouseEvent) {
    // Radix closes a tooltip on click; preventing the default skips that.
    event.preventDefault();
    clearTimeout(hideHint.current);
    setHintOpen(true);
    hideHint.current = setTimeout(() => setHintOpen(false), HINT_MS);
  }

  // aria-disabled rather than disabled, so the button still takes hover and taps for its hint.
  const button = (
    <Button
      type="button"
      variant="text"
      size="icon"
      aria-label={`Delete ${eventName}`}
      aria-disabled={!deletable || undefined}
      className="-m-2 text-red-dark hover:bg-red-light aria-disabled:cursor-not-allowed aria-disabled:text-disabled-foreground aria-disabled:hover:bg-transparent [&_svg]:size-6"
      onClick={deletable ? onDelete : showHint}
    >
      <DeleteOutlined aria-hidden />
    </Button>
  );

  if (deletable) {
    return button;
  }
  return (
    <Tooltip open={hintOpen} onOpenChange={setHintOpen}>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>Only events that haven&apos;t started can be deleted</TooltipContent>
    </Tooltip>
  );
}

export { DeleteEventButton };
