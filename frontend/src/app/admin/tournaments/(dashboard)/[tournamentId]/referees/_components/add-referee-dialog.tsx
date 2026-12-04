"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Chip } from "@/components/primitives/chip";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { useToast } from "@/components/primitives/toast";
import type { AuthUser } from "@/features/auth/types/auth";
import { useSearchSuggestions } from "@/lib/hooks/use-search-suggestions";
import { apiRequest } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";
import type { ListResponse } from "@/types/list-response";
import { errorMessage } from "@/utils/error-message";

import type { EventPools, HeldBy } from "../_services/get-tournament-pools";
import { assignReferee } from "../_services/assign-referee";
import { AssignmentSelects, EMPTY_TARGET, findTarget } from "./assignment-selects";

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
  // Who the picked pool or bout is taken from, once the first submit has warned about them.
  const [replacing, setReplacing] = useState<HeldBy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const userSearch = useSearchSuggestions(async (term) => {
    const query = new URLSearchParams({ q: term, limit: String(SUGGESTION_LIMIT) });
    const result = await apiRequest<ListResponse<AuthUser>>(`/users?${query}`);
    return result.data.map(toSuggestion);
  });

  const timedOut = error === REQUEST_TIMEOUT_MESSAGE;

  function handleOpenChange(next: boolean) {
    setPickedUser(null);
    setTarget(EMPTY_TARGET);
    setMissingPool(false);
    setReplacing(null);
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
    const { event: picked, pool, bout, referee } = findTarget(events, target);
    if (referee && referee.id !== pickedUser.value && !replacing) {
      setReplacing(referee);
      return;
    }

    startTransition(async () => {
      try {
        // Someone already on the staff gets a 409 whose message names the role they hold.
        await apiRequest(`/tournaments/${encodeURIComponent(tournamentId)}/users`, {
          method: "POST",
          body: JSON.stringify({ user_id: pickedUser.value, role: "referee" }),
        });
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
            setReplacing(null);
          }}
          assignable
          wording="sheet"
          invalidPool={missingPool}
        />
        {replacing && pickedUser && (
          <p role="alert" className="text-sm text-red-dark">
            {replacing.name} already referees this. Press Add Referee again to replace them with {pickedUser.name}.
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
