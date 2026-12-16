import { cn } from "cn";

import { CircularProgress } from "@/components/primitives/circular-progress";

interface RefetchingResultsProps {
  refetching: boolean;
  label: string;
  children: React.ReactNode;
}

// Dims the shown results under a spinner while a new query loads.
export function RefetchingResults({ refetching, label, children }: RefetchingResultsProps) {
  return (
    <div aria-busy={refetching}>
      {refetching && (
        // Sticks under the search row; takes no space.
        <div
          role="status"
          className="pointer-events-none sticky top-24 z-10 -mb-6 flex h-6 justify-center transition-opacity duration-150 ease-in-out starting:opacity-0"
        >
          <CircularProgress value={25} aria-hidden className="size-6 motion-safe:animate-spin-ease" />
          <span className="sr-only">{label}</span>
        </div>
      )}
      {/* Inert, so stale results can't be reached by keyboard either. */}
      <div
        inert={refetching}
        className={cn("transition-opacity duration-200 ease-in-out", refetching && "pointer-events-none opacity-50")}
      >
        {children}
      </div>
    </div>
  );
}
