import PlayArrowOutlined from "@mui/icons-material/PlayArrowOutlined";

import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";

import { ActionButton } from "./action-button";

const SIDES = [0, 1];
const HISTORY_ROWS = Array.from({ length: 3 }, (_, index) => index);

export function ScoreboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <span role="status" className="sr-only">
        Loading bout
      </span>
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-1">
          <Text variant="caption" className="uppercase">
            First to
          </Text>
          <Skeleton className="h-3 w-4" />
        </div>
        <ActionButton disabled>
          <PlayArrowOutlined />
          Start match
        </ActionButton>
        <ul aria-hidden className="grid grid-cols-2 gap-3">
          {SIDES.map((side) => (
            <li
              key={side}
              className="flex min-w-0 flex-col items-center gap-4 rounded-[12px] border border-outline bg-card px-3 py-10 shadow-sm"
            >
              <div className="flex w-full flex-col items-center gap-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-32 w-full" />
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3 rounded-[12px] border border-outline bg-card p-4 shadow-sm">
        <Text as="h2" variant="subtitle" className="uppercase">
          Score history
        </Text>
        <ul aria-hidden className="flex flex-col divide-y divide-outline">
          {HISTORY_ROWS.map((index) => (
            <li key={index} className="py-2">
              <Skeleton className="h-5 w-full" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
