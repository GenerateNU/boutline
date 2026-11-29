import ListOutlined from "@mui/icons-material/ListOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";

import { Button } from "@/components/primitives/button";
import { Input } from "@/components/primitives/input";
import { Skeleton } from "@/components/primitives/skeleton";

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

export default function TableauTabLoading() {
  return (
    <div className="flex flex-col">
      <span role="status" className="sr-only">
        Loading tableau
      </span>
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] shrink-0 items-center gap-3 pb-4">
        <label className="flex h-11.5 min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-outline bg-background px-4 shadow-sm">
          <Input
            type="text"
            disabled
            aria-label="Search fencers or clubs"
            placeholder="Enter search text"
            className="h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 placeholder:text-neutral-secondary focus-visible:ring-0"
          />
          <SearchOutlined aria-hidden className="size-5 text-neutral-secondary" />
        </label>
        <Button
          variant="outline"
          size="icon"
          disabled
          className="size-11.5 rounded-[12px] border-outline text-neutral-secondary hover:bg-muted [&_svg]:size-6"
          aria-label="Show as list"
        >
          <ListOutlined />
        </Button>
        <Skeleton className="size-11.5 rounded-[12px]" />
      </div>
      <div aria-hidden className="flex gap-2">
        {ROUND_BUTTONS.map((index) => (
          <Skeleton key={index} className="h-10 flex-1 rounded-md lg:w-32 lg:flex-none" />
        ))}
      </div>
      {/* Runs off the screen edge like the bracket. */}
      <div aria-hidden className="-mx-4 flex gap-11.5 overflow-hidden px-4 pt-6 pb-6 lg:-mx-10 lg:px-10">
        {BRACKET_COLUMNS.map((slots, columnIndex) => (
          <BracketColumnSkeleton key={columnIndex} slots={slots} />
        ))}
      </div>
    </div>
  );
}
