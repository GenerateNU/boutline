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
import { ApiError, apiRequest } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";
import type { ListResponse } from "@/types/list-response";
import { errorMessage } from "@/utils/error-message";

import type { EventPools } from "../_services/get-tournament-pools";
import { assignReferee } from "../_services/assign-referee";
import { AssignmentSelects, type AssignmentTarget } from "./assignment-selects";

const SUGGESTION_LIMIT = 10;
const NO_TARGET: AssignmentTarget = { eventId: "", poolId: "", boutId: "" };
const LABELS = { event: "Event Name", pool: "Pool Number", bout: "Bout Number" };
const PLACEHOLDERS = { event: "Select an option", pool: "Select a pool", bout: "Select a bout" };
interface UserSuggestion {
  value: string;
  label: string;
  name: string;
}

function toSuggestion({ id, firstName, lastName, email }: AuthUser): UserSuggestion {
  const name = `${firstName} ${lastName}`;
  return { value: id, label: `${name} · ${email}`, name };
}

async function addToStaff(tournamentId: string, userId: string, allowExisting: boolean) {
  try {
    await apiRequest(`/tournaments/${encodeURIComponent(tournamentId)}/users`, {
      method: "POST",
      body: JSON.stringify({ user_id: userId, role: "referee" }),
    });
  } catch (err) {
    if (!(allowExisting && err instanceof ApiError && err.status === 409)) {
      throw err;
    }
  }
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
  const [target, setTarget] = useState(NO_TARGET);
  const [missingPool, setMissingPool] = useState(false);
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
    setTarget(NO_TARGET);
    setMissingPool(false);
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
    const picked = events.find(({ id }) => id === target.eventId);
    const pool = picked?.pools.find(({ id }) => id === target.poolId);
    const bout = pool?.bouts.find(({ id }) => id === target.boutId);

    startTransition(async () => {
      try {
        await addToStaff(tournamentId, pickedUser.value, Boolean(pool));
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
          }}
          assignable
          labels={LABELS}
          placeholders={PLACEHOLDERS}
          invalidPool={missingPool}
        />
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
