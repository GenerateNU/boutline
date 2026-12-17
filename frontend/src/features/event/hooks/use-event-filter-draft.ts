import { format } from "date-fns";
import { useState } from "react";

import { eventFilterChips, type EventFilters } from "@/features/event/lib/event-filters";
import { FILTER_PARAMS, NO_VALUES } from "@/features/event/constants";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";

export function useEventFilterDraft(eventDays?: string[]) {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(NO_VALUES);
  const [date, setDate] = useState<Date>();

  function load() {
    setValues(Object.fromEntries(FILTER_PARAMS.map((param) => [param, searchParams.get(param) ?? ""])));
    if (eventDays) {
      setDate(parseDateParam(searchParams.get("date")));
    }
  }

  // The picks so far, as chips at the top of the sheet; removing one only clears it here until Show Events.
  const chips = [
    ...eventFilterChips(values as EventFilters),
    { param: "date", name: "Date", value: date && format(date, "MMM d") },
  ].filter((chip) => chip.value);

  function removeChip(param: string) {
    if (param === "date") {
      setDate(undefined);
    } else {
      setValues({ ...values, [param]: "" });
    }
  }

  function groupProps(param: string) {
    return {
      value: values[param],
      onValueChange: (value: string) => setValues({ ...values, [param]: value }),
    };
  }

  function onOpenChange(next: boolean) {
    if (next) {
      load();
    }
    setOpen(next);
  }

  function reset() {
    setValues(NO_VALUES);
    setDate(undefined);
  }

  function submit() {
    setFilters(eventDays ? { ...values, date: date && formatDateParam(date) } : values);
    setOpen(false);
  }

  return { open, onOpenChange, date, setDate, chips, removeChip, groupProps, reset, submit };
}
