"use client";

import { useParams, useSearchParams } from "next/navigation";

import { Skeleton } from "@/components/primitives/skeleton";
import { useLoadingDraft } from "@/hooks/use-loading-draft";

import { TableauToolbar } from "@/features/tableau/components/tableau-toolbar";
import { tableauDraftKeys } from "@/features/tableau/lib/tableau-draft-helpers";
import { TableauViewMode } from "@/features/tableau/types/tableau-view-mode";

const ROUND_BUTTONS = Array.from({ length: 4 }, (_, index) => index);
// Each bracket column's bout slots: 4, 2 and 1, like a bracket's first rounds.
const BRACKET_COLUMNS = [4, 2, 1].map((bouts) =>
  Array.from({ length: bouts }, (_, index) => index),
);

interface BracketColumnSkeletonProps {
  slots: number[];
}

function BracketColumnSkeleton({ slots }: BracketColumnSkeletonProps) {
  return (
    <ul className="flex w-63.5 shrink-0 flex-col">
      {slots.map((index) => (
        <li key={index} className="flex min-h-35 flex-1 items-center">
          <Skeleton className="h-26.5 w-full rounded-lg" />
        </li>
      ))}
    </ul>
  );
}

// The search and view work before the tableau arrives, and carry over once it does.
function TableauSkeleton() {
  const { eventId } = useParams<{ eventId: string }>();
  const keys = tableauDraftKeys(eventId);
  const linkedQuery = useSearchParams().get("q") ?? "";
  // Null until typed in, so the page tells an untouched search from one cleared here.
  const [typedQuery, setTypedQuery] = useLoadingDraft<string | null>(keys.query, null);
  const [view, setView] = useLoadingDraft<TableauViewMode>(keys.view, "bracket");

  return (
    <div className="flex flex-col">
      <span role="status" className="sr-only">
        Loading tableau
      </span>
      <div className="pb-4">
        <TableauToolbar
          query={typedQuery ?? linkedQuery}
          onQueryChange={setTypedQuery}
          view={view}
          onViewChange={setView}
          pin={<Skeleton className="size-11.5 rounded-[12px]" />}
        />
      </div>
      <div aria-hidden className="flex gap-2">
        {ROUND_BUTTONS.map((index) => (
          <Skeleton key={index} className="h-10 flex-1 rounded-md lg:w-32 lg:flex-none" />
        ))}
      </div>
      {/* Runs off the screen edge like the bracket. */}
      <div aria-hidden className="-mx-4 flex gap-11.5 overflow-hidden px-4 pt-6 pb-6 lg:-mx-10 lg:px-10">
        <div className="hidden w-63.5 shrink-0 lg:block" />
        {BRACKET_COLUMNS.map((slots, columnIndex) => (
          <BracketColumnSkeleton key={columnIndex} slots={slots} />
        ))}
      </div>
    </div>
  );
}

export { TableauSkeleton };
