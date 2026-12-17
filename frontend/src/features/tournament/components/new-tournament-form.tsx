"use client";

import { cn } from "cn";
import ExpandMoreOutlined from "@mui/icons-material/ExpandMoreOutlined";
import { useId } from "react";

import { Button } from "@/components/primitives/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/primitives/collapsible";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { SelectionBar } from "@/components/primitives/selection-bar";
import { Text } from "@/components/primitives/text";

import { useNewTournamentForm } from "@/features/tournament/hooks/use-new-tournament-form";
import { eventPagePath } from "@/features/event/lib/event-page-path";
import { EVENT_FIELD_LABELS, eventTitle, missingEventFields } from "@/features/tournament/lib/tournament-draft-helpers";
import { EventRow } from "@/features/event/components/draft-event-row";
import { TournamentFields } from "./tournament-fields";

function NewTournamentForm() {
  const {
    draft,
    isSaving,
    listedEvents,
    attempted,
    editing,
    selected,
    confirmingRemove,
    setConfirmingRemove,
    confirmingDiscard,
    setConfirmingDiscard,
    removalTitles,
    locationResetKey,
    errors,
    submitMessage,
    eventNoun,
    handleField,
    handleLocation,
    handleAddEvent,
    setEventSelected,
    clearSelected,
    toggleEditing,
    confirmRemove,
    handleRemoveSelected,
    handleDiscard,
    handleSubmit,
  } = useNewTournamentForm();
  const eventsHeadingId = useId();

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-6", editing && selected.size > 0 && "pb-36")}>
      <fieldset disabled={isSaving} className="flex min-w-0 flex-col gap-6">
        <TournamentFields
          key={locationResetKey}
          draft={draft}
          onField={handleField}
          onLocation={handleLocation}
          attempted={attempted}
        />

        <Collapsible defaultOpen>
          <div className="relative flex items-center justify-between">
            <Text as="h2" id={eventsHeadingId} variant="title" className="text-lg font-medium text-obsidian">
              Create Events
            </Text>
            {/* A button can't hold the heading, so the trigger is the chevron and its
                ::after stretches over the header to keep the whole row clickable. */}
            <CollapsibleTrigger
              aria-labelledby={eventsHeadingId}
              className="group/trigger flex shrink-0 cursor-pointer items-center outline-none after:absolute after:-inset-2 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              <ExpandMoreOutlined
                aria-hidden
                className="size-5 text-neutral-secondary transition-transform group-data-[state=open]/trigger:rotate-180"
              />
            </CollapsibleTrigger>
          </div>
          {/* The negative margin and matching padding leave room for focus rings,
              which the animation's overflow-hidden would otherwise clip. */}
          <CollapsibleContent className="-mx-1 -mb-1 px-1 pb-1">
            <div className="flex flex-col gap-3 pt-3">
              <div className="flex gap-2">
                <Button type="button" size="sm" onClick={handleAddEvent}>
                  Add Events
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={editing ? "filled" : "outline"}
                  disabled={listedEvents.length === 0}
                  onClick={toggleEditing}
                >
                  {editing ? "Exit Edit Mode" : "Edit Mode"}
                </Button>
              </div>
              <ul
                aria-label="Events"
                className="flex flex-col gap-3 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:gap-4"
              >
                {listedEvents.map((draftEvent, index) => (
                  <EventRow
                    key={draftEvent.id}
                    title={eventTitle(draftEvent, index)}
                    edit={
                      editing && !isSaving
                        ? {
                            href: eventPagePath(draftEvent.id),
                            selected: selected.has(draftEvent.id),
                            onSelectedChange: (isSelected) => setEventSelected(draftEvent.id, isSelected),
                          }
                        : undefined
                    }
                    errors={errors.events[draftEvent.id] ?? []}
                    missing={
                      draftEvent.saved ? [] : missingEventFields(draftEvent).map((field) => EVENT_FIELD_LABELS[field])
                    }
                  />
                ))}
              </ul>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </fieldset>

      <div className="flex flex-col gap-3 lg:max-w-mobile">
        {submitMessage ? (
          <p role="alert" className="text-xs text-red-dark">
            {submitMessage}
          </p>
        ) : null}
        <Button
          type="button"
          variant="tonal"
          className="w-full"
          disabled={isSaving}
          onClick={() => setConfirmingDiscard(true)}
        >
          Discard Tournament
        </Button>
        <Button type="submit" className="w-full" disabled={isSaving}>
          Continue
        </Button>
      </div>

      {editing && selected.size > 0 ? (
        <SelectionBar count={selected.size} onClear={clearSelected}>
          <Button type="button" variant="outline" disabled={isSaving} onClick={confirmRemove}>
            Remove
          </Button>
        </SelectionBar>
      ) : null}

      <Modal
        open={confirmingRemove}
        onOpenChange={setConfirmingRemove}
        title={`Are you sure you would like to delete ${eventNoun} ${removalTitles.join(", ")}?`}
      >
        {/* The labels are too long to sit side by side, so the buttons stack. */}
        <ModalFooter className="grid-cols-1">
          <Button type="button" variant="outline" onClick={() => setConfirmingRemove(false)}>
            No, I changed my mind
          </Button>
          <Button type="button" variant="destructive" onClick={handleRemoveSelected}>
            Yes, I want to delete {eventNoun}
          </Button>
        </ModalFooter>
      </Modal>

      <ConfirmDeleteModal
        open={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
        title="Discard Tournament?"
        pending={false}
        onConfirm={handleDiscard}
      />
    </form>
  );
}

export { NewTournamentForm };
