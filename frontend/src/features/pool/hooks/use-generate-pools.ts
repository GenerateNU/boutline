import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { MIN_FENCERS_PER_POOL } from "@/features/pool/lib/pool-limits";
import { pluralize } from "@/lib/pluralize";
import { RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { createProposedPools } from "@/features/pool/services/create-proposed-pools";
import { ensurePoolStage } from "@/features/pool-stage/services/ensure-pool-stage";
import { proposePools } from "@/features/pool/services/propose-pools";
import { ProposedPool } from "@/features/pool/types/proposed-pool";

interface GeneratePoolsOptions {
  eventId: string;
  poolStageId: string | null;
  checkedInCount: number;
  fencerCount: number;
}

export function useGeneratePools({ eventId, poolStageId, checkedInCount, fencerCount }: GeneratePoolsOptions) {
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

  return { open, proposal, proposeError, timedOut, pending, count, tooFewCheckedIn, checkedInText, handleOpenChange, handleCreate };
}
