import { isSameDay } from "date-fns";
import { useState } from "react";

import { useToday } from "@/features/tournament/hooks/use-today";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { parseDateParam } from "@/features/tournament/lib/date-param";

interface CalendarPickerOptions {
  defaultDay?: string;
  eventDays: string[];
  onlyEventDays: boolean;
}

export function useCalendarPicker({ defaultDay, eventDays, onlyEventDays }: CalendarPickerOptions) {
  const { searchParams, setDate } = useTournamentFilters();
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>();
  const [month, setMonth] = useState<Date>();

  const modifiers = { hasEvent: eventDays.flatMap((day) => parseDateParam(day) ?? []) };
  const isPickable = (day: Date) =>
    !onlyEventDays || modifiers.hasEvent.some((eventDay) => isSameDay(eventDay, day));

  function openCalendar() {
    const urlDay = parseDateParam(searchParams.get("date"));
    const pickedDay = urlDay && isPickable(urlDay) ? urlDay : undefined;
    const selected = pickedDay ?? parseDateParam(defaultDay) ?? today;
    setDraft(selected);
    setMonth(selected);
    setOpen(true);
  }

  function submit() {
    // The fallback draft (today) may not be an event day, nor may one the filters just removed.
    if (draft && isPickable(draft)) {
      setDate(draft);
    }
    setOpen(false);
  }

  return {
    hasDate: searchParams.has("date"),
    today,
    open,
    setOpen,
    draft,
    setDraft,
    month,
    setMonth,
    modifiers,
    isPickable,
    openCalendar,
    submit,
  };
}
