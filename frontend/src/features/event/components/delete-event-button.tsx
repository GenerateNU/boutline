"use client";

import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import { Button } from "@/components/primitives/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/primitives/tooltip";
import { useDeleteEventHint } from "@/features/event/hooks/use-delete-event-hint";

interface DeleteEventButtonProps {
  eventName: string;
  // The backend only deletes events that haven't started.
  deletable: boolean;
  onDelete: () => void;
}

function DeleteEventButton({ eventName, deletable, onDelete }: DeleteEventButtonProps) {
  const { hintOpen, setHintOpen, showHint } = useDeleteEventHint();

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
