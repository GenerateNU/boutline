"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { TextField } from "@/components/primitives/text-field";
import { AutofillButton } from "@/features/demo/components/autofill-button";
import { listDemoTournaments } from "@/features/demo/services/list-demo-tournaments";
import type { Tournament } from "@/features/tournament/types/tournament";
import { apiRequest } from "@/services/api-request";

interface PrivateTournamentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo: React.RefObject<HTMLElement | null>;
  signedIn: boolean;
}

function PrivateTournamentDialog({
  open,
  onOpenChange,
  returnFocusTo,
  signedIn,
}: PrivateTournamentDialogProps) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const request = useRef<AbortController | null>(null);

  function handleOpenChange(next: boolean) {
    request.current?.abort();
    setError(null);
    onOpenChange(next);
  }

  async function handleAutofill() {
    try {
      const { data } = await listDemoTournaments(1);
      if (data.length === 0) {
        setError("No demo tournaments yet.");
        return;
      }
      setError(null);
      setCode(data[0].code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load demo tournaments");
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = code.trim();
    const controller = new AbortController();
    request.current = controller;

    startTransition(async () => {
      try {
        const tournament = await apiRequest<Tournament>(
          `/tournaments/code/${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        handleOpenChange(false);
        router.push(`/tournaments/${tournament.id}`);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Tournament not found");
        }
      }
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Private tournament"
      description="Enter the code from your tournament organizer."
      // There's no Dialog.Trigger to return focus to, so Radix would drop it on <body>.
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        returnFocusTo.current?.focus();
      }}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {signedIn && (
          <AutofillButton onAutofill={handleAutofill} className="self-end" />
        )}
        <TextField
          name="code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-label="Tournament code"
          placeholder="Tournament code"
          required
          minLength={6}
          autoComplete="off"
          aria-invalid={error !== null}
          supportingText={error}
        />
        <ModalFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            Submit
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

export { PrivateTournamentDialog };
