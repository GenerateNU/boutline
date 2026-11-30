import DeleteIcon from "@mui/icons-material/Delete";

import { Button } from "@/components/primitives/button";

interface DeleteIconButtonProps {
  label: string;
  // Disables the button and explains why on hover.
  disabledReason?: string;
  onClick: () => void;
}

export function DeleteIconButton({ label, disabledReason, onClick }: DeleteIconButtonProps) {
  return (
    <Button
      type="button"
      variant="text"
      aria-label={label}
      title={disabledReason}
      disabled={disabledReason !== undefined}
      onClick={onClick}
      // pointer-events stay on while disabled so the hover tooltip can explain why.
      className="-m-1 size-auto rounded-md p-1 text-red-dark hover:bg-red-light disabled:pointer-events-auto disabled:cursor-not-allowed disabled:hover:bg-transparent [&_svg]:size-6"
    >
      <DeleteIcon aria-hidden />
    </Button>
  );
}
