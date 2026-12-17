import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { competitorName } from "@/features/competitor/lib/competitor-name";
import { checkInCompetitors } from "@/features/competitor/services/check-in-competitors";
import { deleteCompetitors } from "@/features/competitor/services/delete-competitors";
import { listCompetitors, type CompetitorQuery } from "@/features/competitor/services/list-competitors";
import { useInfiniteList } from "@/hooks/use-infinite-list";
import { pluralize } from "@/lib/pluralize";
import type { Competitor, CompetitorBatchResult } from "@/features/competitor/types/competitor";
import { errorMessage } from "@/lib/error-message";

function batchOutcome(doneLabel: string, sent: Competitor[], { succeeded, failed }: CompetitorBatchResult) {
  const names = new Map(sent.map((competitor) => [competitor.id, competitorName(competitor)]));
  const outcome: string[] = [];
  if (succeeded.length > 0) {
    outcome.push(`${doneLabel} ${succeeded.length} ${pluralize(succeeded.length, "fencer")}.`);
  }
  if (failed.length > 0) {
    outcome.push(`Couldn't update ${failed.map(({ id, message }) => `${names.get(id)}: ${message}`).join("; ")}`);
  }
  return outcome.join(" ");
}

interface FencerCheckInOptions {
  competitors: Competitor[];
  total: number;
  pageSize: number;
  query: CompetitorQuery;
}

export function useFencerCheckIn({ competitors, total, pageSize, query }: FencerCheckInOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [pending, startTransition] = useTransition();
  const { items: rows, ...end } = useInfiniteList(competitors, total, async (offset) => {
    const { data } = await listCompetitors(query, pageSize, offset);
    return data;
  });
  const chosen = rows.filter(({ id }) => selected.has(id));

  function selectFencer(id: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (on) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  function checkInSelected(checkedIn: boolean) {
    const sent = chosen;
    startTransition(async () => {
      try {
        const result = await checkInCompetitors(query.tournamentId, sent.map(({ id }) => id), checkedIn);
        toast({ description: batchOutcome(checkedIn ? "Marked present" : "Marked absent", sent, result) });
        // Keeps fencers ticked while this ran.
        const handled = new Set(sent.map(({ id }) => id));
        setSelected((current) => new Set([...current].filter((id) => !handled.has(id))));
        router.refresh();
      } catch (err) {
        toast({ description: `Couldn't update the selected fencers: ${errorMessage(err)}` });
      }
    });
  }

  function removeSelected() {
    const sent = chosen;
    startTransition(async () => {
      try {
        const result = await deleteCompetitors(query.tournamentId, sent.map(({ id }) => id));
        toast({ description: batchOutcome("Removed", sent, result) });
        // Keeps fencers ticked while this ran.
        const handled = new Set(sent.map(({ id }) => id));
        setSelected((current) => new Set([...current].filter((id) => !handled.has(id))));
        setConfirmingRemove(false);
        router.refresh();
      } catch (err) {
        toast({ description: `Couldn't update the selected fencers: ${errorMessage(err)}` });
        setConfirmingRemove(false);
      }
    });
  }

  return {
    rows,
    end,
    selected,
    clearSelected: () => setSelected(new Set()),
    chosen,
    confirmingRemove,
    setConfirmingRemove,
    pending,
    selectFencer,
    checkInSelected,
    removeSelected,
  };
}
