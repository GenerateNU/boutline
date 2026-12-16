import { Button } from "@/components/primitives/button";

interface ListErrorProps {
  error: string;
  retry: () => void;
}

function ListError({ error, retry }: ListErrorProps) {
  return (
    <div className="flex flex-col items-center gap-2 py-3">
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
      <Button type="button" variant="outline" size="sm" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

export { ListError };
