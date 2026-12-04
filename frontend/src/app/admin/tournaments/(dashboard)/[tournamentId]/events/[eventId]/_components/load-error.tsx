import { Button } from "@/components/primitives/button";

interface LoadErrorProps {
  message: string;
  onRetry: () => void;
}

// A dashboard tab or view whose data failed to load. It can't say why: Next hides Server
// Component errors in production, and the server log has the detail.
export function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div className="flex flex-col items-center gap-2 py-6">
      <p role="alert" className="text-sm text-destructive">
        {message}
      </p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
