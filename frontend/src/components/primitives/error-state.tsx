import { cn } from "cn";

import { Button } from "@/components/primitives/button";

interface ErrorStateProps {
  message: string;
  retry: () => void;
  pending?: boolean;
  className?: string;
}

function ErrorState({ message, retry, pending, className }: ErrorStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2 py-3", className)}>
      <p role="alert" className="text-sm text-destructive">
        {message}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={retry}
        disabled={pending}
      >
        Try again
      </Button>
    </div>
  );
}

export { ErrorState };
