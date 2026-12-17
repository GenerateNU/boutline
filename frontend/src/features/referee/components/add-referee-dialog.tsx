"use client";

import { Button } from "@/components/primitives/button";
import { Chip } from "@/components/primitives/chip";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { Modal, ModalFooter } from "@/components/primitives/modal";

import type { EventPools } from "@/features/pool/services/get-tournament-pools";
import { useAddReferee } from "@/features/referee/hooks/use-add-referee";
import { AssignmentSelects, replaceMessage } from "./assignment-selects";

interface AddRefereeDialogProps {
  tournamentId: string;
  events: EventPools[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo: React.RefObject<HTMLElement | null>;
}

function AddRefereeDialog({ tournamentId, events, open, onOpenChange, returnFocusTo }: AddRefereeDialogProps) {
  const {
    pickedUser,
    clearPickedUser,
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
  } = useAddReferee({ tournamentId, events, onOpenChange });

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
            <Chip onDismiss={clearPickedUser} dismissLabel={`Remove ${pickedUser.name}`}>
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
          onPick={pickUser}
          noun="users"
        />
        <AssignmentSelects
          events={events}
          value={target}
          onChange={changeTarget}
          assignable
          wording="sheet"
          invalidPool={missingPool}
        />
        {holder && warning && pickedUser && (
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
