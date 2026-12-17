import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { getTournamentByCode } from "@/features/tournament/services/get-tournament-by-code";

export function usePrivateTournamentForm(onOpenChange: (open: boolean) => void) {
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = code.trim();
    const controller = new AbortController();
    request.current = controller;

    startTransition(async () => {
      try {
        const tournament = await getTournamentByCode(trimmed, controller.signal);
        handleOpenChange(false);
        router.push(`/tournaments/${tournament.id}`);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Tournament not found");
        }
      }
    });
  }

  return { code, setCode, error, pending, handleOpenChange, handleSubmit };
}
