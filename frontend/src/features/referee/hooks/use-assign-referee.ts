import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import type { EventPools } from "@/features/pool/services/get-tournament-pools";
import { moveReferee } from "@/features/referee/services/move-referee";
import { findTarget, holderOf } from "@/features/referee/components/assignment-selects";
import { AssignmentTarget } from "@/features/referee/types/assignment-target";

interface AssignRefereeOptions {
  tournamentId: string;
  refereeId: string;
  refereeName: string;
  events: EventPools[];
  initial: AssignmentTarget;
  previous: Pick<AssignmentTarget, "poolId" | "boutId"> | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function useAssignReferee({
  tournamentId,
  refereeId,
  refereeName,
  events,
  initial,
  previous,
  open,
  onOpenChange,
}: AssignRefereeOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [target, setTarget] = useState(initial);
  const [missing, setMissing] = useState(false);
  // Who the first submit warned about; if the holder changes, the next submit warns again.
  const [warned, setWarned] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [wasOpen, setWasOpen] = useState(open);

  // `initial` can change while closed, so reseed on every open.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTarget(initial);
    }
  }

  const timedOut = error === REQUEST_TIMEOUT_MESSAGE;
  const holder = holderOf(events, target, refereeId);
  const warning = holder !== null && warned === holder.id;

  function handleOpenChange(next: boolean) {
    setTarget(initial);
    setMissing(false);
    setWarned(null);
    setError(null);
    onOpenChange(next);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target.eventId || !target.poolId) {
      setMissing(true);
      return;
    }
    setMissing(false);
    setError(null);

    if (holder && !warning) {
      setWarned(holder.id);
      return;
    }
    const { pool, bout } = findTarget(events, target);
    const destination = [pool?.label, bout?.label].filter(Boolean).join(" · ");
    const moving = previous !== null && (previous.poolId !== target.poolId || previous.boutId !== target.boutId);

    startTransition(async () => {
      try {
        await moveReferee(tournamentId, refereeId, moving ? previous : null, target);
        router.refresh();
        toast({ description: `Assigned ${refereeName} to ${destination}` });
        handleOpenChange(false);
      } catch (err) {
        setError(errorMessage(err));
      }
    });
  }

  return { target, setTarget, missing, holder, warning, error, timedOut, pending, handleOpenChange, handleSubmit };
}
