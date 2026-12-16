"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Sheet } from "@/components/primitives/sheet";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { useToast } from "@/components/primitives/toast";
import { MIN_FENCERS_PER_POOL } from "@/lib/pool/pool-limits";
import { pluralize } from "@/lib/pluralize";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { createProposedPools } from "@/services/pool/create-proposed-pools";
import { ensurePoolStage } from "@/services/pool-stage/ensure-pool-stage";
import { proposePools } from "@/services/pool/propose-pools";
import { ProposedPool } from "@/types/proposed-pool";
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
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  // null while loading.
  const [proposal, setProposal] = useState<ProposedPool[] | null>(null);
  const [proposeError, setProposeError] = useState<string | null>(null);
  const [createdStageId, setCreatedStageId] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [pending, startTransition] = useTransition();
  const latestRequest = useRef(0);
  const pendingStage = useRef<Promise<string> | null>(null);

  const stageId = poolStageId ?? createdStageId;
  const count = proposal?.length ?? 0;
  const tooFewCheckedIn = checkedInCount < MIN_FENCERS_PER_POOL;
  const checkedInText = `${checkedInCount}/${fencerCount} ${pluralize(fencerCount, "fencer")} checked in`;

  // Openings share one in-flight stage creation, so reopening mid-request can't create a second stage.
  async function createStageOnce(): Promise<string> {
    pendingStage.current ??= ensurePoolStage(eventId, null);
    try {
      return await pendingStage.current;
    } catch (err) {
      pendingStage.current = null;
      throw err;
    }
  }

  async function propose() {
    const request = ++latestRequest.current;
    try {
      const id = stageId ?? (await createStageOnce());
      if (id !== stageId) {
        setCreatedStageId(id);
        router.refresh();
      }
      const pools = await proposePools(id);
      if (request === latestRequest.current) {
        setProposal(pools);
      }
    } catch (err) {
      if (request === latestRequest.current) {
        setProposeError(errorMessage(err));
      }
    }
  }

  // Check-ins change between openings, so every opening proposes afresh. Started here rather than in an
  // effect because StrictMode would run an effect twice and create two pool stages.
  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setProposal(null);
      setProposeError(null);
      setTimedOut(false);
      if (!tooFewCheckedIn) {
        void propose();
      }
    }
  }

  function handleCreate() {
    if (stageId === null || proposal === null) {
      return;
    }
    setTimedOut(false);
    startTransition(async () => {
      try {
        await createProposedPools(stageId, proposal);
        toast({ description: `${count} ${pluralize(count, "pool")} created` });
        router.refresh();
        setOpen(false);
      } catch (err) {
        if (err instanceof RequestTimeoutError) {
          setTimedOut(true);
        } else {
          toast({ description: errorMessage(err) });
        }
      }
    });
  }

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
