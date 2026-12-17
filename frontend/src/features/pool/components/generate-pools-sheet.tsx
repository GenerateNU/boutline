"use client";

import { Button } from "@/components/primitives/button";
import { Sheet } from "@/components/primitives/sheet";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { MIN_FENCERS_PER_POOL } from "@/features/pool/lib/pool-limits";
import { pluralize } from "@/lib/pluralize";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";

import { useGeneratePools } from "@/features/pool/hooks/use-generate-pools";
import { ProposedPoolGroup } from "./proposed-pool-group";

const SKELETON_BLOCKS = [0, 1];

interface GeneratePoolsSheetProps {
  eventId: string;
  poolStageId: string | null;
  checkedInCount: number;
  fencerCount: number;
  disabled?: boolean;
}

function GeneratePoolsSheet({ eventId, poolStageId, checkedInCount, fencerCount, disabled }: GeneratePoolsSheetProps) {
  const {
    open,
    proposal,
    proposeError,
    timedOut,
    pending,
    count,
    tooFewCheckedIn,
    checkedInText,
    handleOpenChange,
    handleCreate,
  } = useGeneratePools({ eventId, poolStageId, checkedInCount, fencerCount });

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !pending && handleOpenChange(next)}
      title="Generate Pools"
      description="Review the proposed pools before creating them."
      trigger={
        <Button size="sm" variant="outline" disabled={disabled}>
          Generate Pools
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <Text variant="muted">
          {tooFewCheckedIn
            ? `${checkedInText}. Check in at least ${MIN_FENCERS_PER_POOL} on the Fencers tab to generate pools.`
            : checkedInText}
        </Text>
        {!tooFewCheckedIn &&
          (proposeError ? (
            <p role="alert" className="text-sm text-red-dark">
              {proposeError}
            </p>
          ) : proposal === null ? (
            <>
              <p role="status" className="sr-only">
                Loading proposed pools…
              </p>
              {SKELETON_BLOCKS.map((block) => (
                <Skeleton key={block} className="h-40 rounded-[12px]" />
              ))}
            </>
          ) : (
            proposal.map((pool) => <ProposedPoolGroup key={pool.number} pool={pool} />)
          ))}
        {timedOut && (
          <p role="alert" className="text-sm text-red-dark">
            {REQUEST_TIMEOUT_MESSAGE}
          </p>
        )}
        <Button className="w-full" disabled={pending || count === 0} onClick={handleCreate}>
          {timedOut ? "Retry" : `Create ${count} ${pluralize(count, "pool")}`}
        </Button>
      </div>
    </Sheet>
  );
}

export { GeneratePoolsSheet };
