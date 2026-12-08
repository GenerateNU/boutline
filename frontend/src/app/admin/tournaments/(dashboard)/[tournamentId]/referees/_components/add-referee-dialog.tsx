"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Chip } from "@/components/primitives/chip";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { useToast } from "@/components/primitives/toast";
import type { AuthUser } from "@/features/auth/types/auth";
import { AutofillButton } from "@/features/demo/components/autofill-button";
import { findDemoReferee } from "@/features/demo/services/find-demo-referee";
import { useSearchSuggestions } from "@/lib/hooks/use-search-suggestions";
import { apiRequest } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";
import type { ListResponse } from "@/types/list-response";
import { errorMessage } from "@/utils/error-message";

import type { EventPools } from "../_services/get-tournament-pools";
import { assignReferee } from "../_services/assign-referee";
import { AssignmentSelects, EMPTY_TARGET, findTarget, holderOf, replaceMessage } from "./assignment-selects";

const SUGGESTION_LIMIT = 10;
interface UserSuggestion {
  value: string;
  label: string;
  name: string;
}

function toSuggestion({ id, firstName, lastName, email }: AuthUser): UserSuggestion {
  const name = `${firstName} ${lastName}`;
  return { value: id, label: `${name} · ${email}`, name };
}

interface AddRefereeDialogProps {
  tournamentId: string;
  events: EventPools[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo: React.RefObject<HTMLElement | null>;
}

function AddRefereeDialog({ tournamentId, events, open, onOpenChange, returnFocusTo }: AddRefereeDialogProps) {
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
    const query = new URLSearchParams({ q: term, limit: String(SUGGESTION_LIMIT) });
    const result = await apiRequest<ListResponse<AuthUser>>(`/users?${query}`);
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

  async function handleAutofill() {
    try {
      const referee = await findDemoReferee();
      if (!referee) {
        setError("Demo referee account not found.");
        return;
      }
      setError(null);
      setPickedUser(toSuggestion(referee));
    } catch (err) {
      setError(errorMessage(err));
    }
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
          await apiRequest(`/tournaments/${encodeURIComponent(tournamentId)}/users`, {
            method: "POST",
            body: JSON.stringify({ user_id: pickedUser.value, role: "referee" }),
          });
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

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !pending && handleOpenChange(next)}
      title="Add Referees"
      description="Search by name or email."
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        returnFocusTo.current?.focus();
      }}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <AutofillButton className="self-end" onAutofill={handleAutofill} />
        {pickedUser && (
          <div className="flex flex-wrap gap-2">
            <Chip onDismiss={() => setPickedUser(null)} dismissLabel={`Remove ${pickedUser.name}`}>
              {pickedUser.label}
            </Chip>
          </div>
        )}
        <FilterSearchField
          label="Name"
          placeholder="Search by name or email"
          value={userSearch.query}
          onChange={(event) => userSearch.change(event.target.value)}
          suggestions={userSearch.suggestions}
          failed={userSearch.failed}
          loading={userSearch.loading}
          selected={pickedUser?.value ?? ""}
          onPick={(id) => {
            setPickedUser(userSearch.suggestions?.find(({ value }) => value === id) ?? null);
            userSearch.clear();
          }}
          noun="users"
        />
        <AssignmentSelects
          events={events}
          value={target}
          onChange={(next) => {
            setTarget(next);
            setMissingPool(false);
          }}
          assignable
          wording="sheet"
          invalidPool={missingPool}
        />
        {warning && pickedUser && (
          <p role="alert" className="text-sm text-red-dark">
            {replaceMessage(holder, "Add Referee", pickedUser.name)}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-dark">
            {error}
          </p>
        )}
        <ModalFooter className="grid-cols-1">
          <Button type="submit" disabled={!pickedUser || pending}>
            {timedOut ? "Retry" : "Add Referee"}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

export { AddRefereeDialog };
