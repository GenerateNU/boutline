import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import type { AuthUser } from "@/features/auth/types/auth";
import { useSearchSuggestions } from "@/hooks/use-search-suggestions";
import { addReferee } from "@/features/referee/services/add-referee";
import { searchUsers } from "@/features/referee/services/search-users";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import type { EventPools } from "@/features/pool/services/get-tournament-pools";
import { assignReferee } from "@/features/referee/services/assign-referee";
import { findTarget, holderOf } from "@/features/referee/components/assignment-selects";
import { UserSuggestion } from "@/features/referee/types/user-suggestion";
import { SUGGESTION_LIMIT, EMPTY_TARGET } from "@/features/referee/constants";

function toSuggestion({ id, firstName, lastName, email }: AuthUser): UserSuggestion {
  const name = `${firstName} ${lastName}`;
  return { value: id, label: `${name} · ${email}`, name };
}

interface AddRefereeOptions {
  tournamentId: string;
  events: EventPools[];
  onOpenChange: (open: boolean) => void;
}

export function useAddReferee({ tournamentId, events, onOpenChange }: AddRefereeOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [pickedUser, setPickedUser] = useState<UserSuggestion | null>(null);
  const [target, setTarget] = useState(EMPTY_TARGET);
  const [missingPool, setMissingPool] = useState(false);
  // Who the first submit warned about; if the holder changes, the next submit warns again.
  const [warned, setWarned] = useState<string | null>(null);
  // Who this dialog already put on the staff, so a retry after a failed assign only assigns.
  const [added, setAdded] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const userSearch = useSearchSuggestions(async (term) => {
    const result = await searchUsers(term, SUGGESTION_LIMIT);
    return result.data.map(toSuggestion);
  });

  const timedOut = error === REQUEST_TIMEOUT_MESSAGE;
  const holder = holderOf(events, target, pickedUser?.value ?? "");
  const warning = holder !== null && warned === holder.id;

  function handleOpenChange(next: boolean) {
    setPickedUser(null);
    setTarget(EMPTY_TARGET);
    setMissingPool(false);
    setWarned(null);
    setAdded(null);
    setError(null);
    userSearch.clear();
    onOpenChange(next);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pickedUser) {
      return;
    }
    if (target.eventId && !target.poolId) {
      setMissingPool(true);
      return;
    }
    setError(null);
    if (holder && !warning) {
      setWarned(holder.id);
      return;
    }
    const { event: picked, pool, bout } = findTarget(events, target);

    startTransition(async () => {
      try {
        // Someone already on the staff gets a 409 whose message names the role they hold.
        if (added !== pickedUser.value) {
          await addReferee(tournamentId, pickedUser.value);
          setAdded(pickedUser.value);
        }
        if (pool) {
          await assignReferee(pickedUser.value, target);
        }
        router.refresh();
        const place = [picked?.name, pool?.label, bout?.label].filter(Boolean).join(" · ");
        toast({
          description: pool
            ? `Added ${pickedUser.name} as the referee for ${place}`
            : `Added ${pickedUser.name} as a referee`,
        });
        handleOpenChange(false);
      } catch (err) {
        // Not atomic, left as is: the add may have gone through before the assign failed. That
        // leaves a valid staff member with no assignment, and Retry only assigns.
        router.refresh();
        setError(errorMessage(err));
      }
    });
  }

  function changeTarget(next: typeof target) {
    setTarget(next);
    setMissingPool(false);
  }

  function pickUser(id: string) {
    setPickedUser(userSearch.suggestions?.find(({ value }) => value === id) ?? null);
    userSearch.clear();
  }

  return {
    pickedUser,
    clearPickedUser: () => setPickedUser(null),
    pickUser,
    userSearch,
    target,
    changeTarget,
    missingPool,
    holder,
    warning,
    error,
    timedOut,
    pending,
    handleOpenChange,
    handleSubmit,
  };
}
