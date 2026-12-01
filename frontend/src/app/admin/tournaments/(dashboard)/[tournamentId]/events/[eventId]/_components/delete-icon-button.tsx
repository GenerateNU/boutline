import { cn } from "cn";
import DeleteIcon from "@mui/icons-material/Delete";

interface DeleteIconButtonProps {
  label: string;
  // Disables the button and explains why on hover.
  disabledReason?: string;
  onClick: () => void;
  iconClassName?: string;
}

export function DeleteIconButton({ label, disabledReason, onClick, iconClassName }: DeleteIconButtonProps) {
  // A native button, since the Button primitive turns off pointer events when disabled, which would hide the reason.
  return (
    <button
      type="button"
      aria-label={label}
      title={disabledReason}
      disabled={disabledReason !== undefined}
      onClick={onClick}
      className="-m-1 shrink-0 cursor-pointer rounded-md p-1 text-red-dark outline-none hover:bg-red-light focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:text-disabled-foreground disabled:hover:bg-transparent"
    >
      <DeleteIcon aria-hidden className={cn("size-6", iconClassName)} />
    </button>
  );
}
