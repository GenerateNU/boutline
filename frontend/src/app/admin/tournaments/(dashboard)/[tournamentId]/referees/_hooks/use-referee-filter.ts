import { useState } from "react";

import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { useFilterSearch } from "@/hooks/use-filter-search";
import { searchReferees } from "@/features/referee/services/search-referees";
import { REFEREE_STATUS_OPTIONS } from "@/features/referee/constants";

import type { EventPools } from "../_services/get-tournament-pools";
import { findTarget } from "../_components/assignment-selects";
import { SUGGESTION_LIMIT, EMPTY_TARGET } from "../constants";

interface RefereeFilterOptions {
  tournamentId: string;
  canSearchEmails: boolean;
  events: EventPools[];
}

export function useRefereeFilter({ tournamentId, canSearchEmails, events }: RefereeFilterOptions) {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [target, setTarget] = useState(EMPTY_TARGET);
  const { event, pool, bout } = findTarget(events, target);

  async function findReferees(params: Record<string, string>) {
    const { data } = await searchReferees(tournamentId, SUGGESTION_LIMIT, params);
    return data;
  }

  const refereeField = useFilterSearch(async (term) =>
    (await findReferees({ q: term })).map(({ first_name, last_name }) => {
      const name = `${first_name} ${last_name}`;
      return { value: name, label: name };
    }),
  );
  const emailField = useFilterSearch(async (term) =>
    (await findReferees({ email: term })).flatMap(({ email }) => (email ? [{ value: email, label: email }] : [])),
  );

  const activeTags = [
    { name: "Referee", value: refereeField.value, clear: () => refereeField.reset() },
    { name: "Email", value: emailField.value, clear: () => emailField.reset() },
    {
      name: "Status",
      value: REFEREE_STATUS_OPTIONS.find((option) => option.value === status)?.label,
      clear: () => setStatus(""),
    },
    { name: "Event", value: event?.name, clear: () => setTarget(EMPTY_TARGET) },
    { name: "Pool", value: pool?.label, clear: () => setTarget({ ...target, poolId: "", boutId: "" }) },
    { name: "Bout", value: bout?.label, clear: () => setTarget({ ...target, boutId: "" }) },
  ].filter((tag) => tag.value);

  function handleOpenChange(next: boolean) {
    // Each open starts from the filters in the URL, so closing without
    // "Show Referees" throws the unsaved picks away.
    if (next) {
      refereeField.reset(searchParams.get("q") ?? "");
      emailField.reset(searchParams.get("email") ?? "");
      setStatus(searchParams.get("status") ?? "");
      setTarget({
        eventId: searchParams.get("event") ?? "",
        poolId: searchParams.get("pool") ?? "",
        boutId: searchParams.get("bout") ?? "",
      });
    }
    setOpen(next);
  }

  function handleReset() {
    refereeField.reset();
    emailField.reset();
    setStatus("");
    setTarget(EMPTY_TARGET);
  }

  function handleSubmit() {
    setFilters({
      q: refereeField.submitValue(),
      email: canSearchEmails ? emailField.submitValue() : (searchParams.get("email") ?? undefined),
      status,
      event: target.eventId,
      pool: target.poolId,
      bout: target.boutId,
    });
    setOpen(false);
  }

  return {
    open,
    status,
    setStatus,
    target,
    setTarget,
    refereeField,
    emailField,
    activeTags,
    handleOpenChange,
    handleReset,
    handleSubmit,
  };
}
