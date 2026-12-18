import { addDays, differenceInCalendarDays, isSameDay } from "date-fns";
import { useEffect, useEffectEvent, useState } from "react";

import { useDayDrag } from "@/features/tournament/hooks/use-day-drag";
import { useToday } from "@/features/tournament/hooks/use-today";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";
import { fitsOnePage, pageStart, shiftPage, stripDays } from "@/features/tournament/lib/strip-days";
import { useMediaQuery } from "@/hooks/use-media-query";
import { VISIBLE_DAYS, WIDE_VISIBLE_DAYS, LAPTOP_QUERY } from "@/features/tournament/constants";

interface WeekStripOptions {
  defaultDay?: string;
  deselectable: boolean;
  wide: boolean;
  days?: string[];
  maxVisibleDays?: number;
}

export function useWeekStrip({ defaultDay, deselectable, wide, days, maxVisibleDays }: WeekStripOptions) {
  const isLaptop = useMediaQuery(LAPTOP_QUERY);
  const defaultVisibleDays = wide && isLaptop ? WIDE_VISIBLE_DAYS : VISIBLE_DAYS;
  const visibleDays = maxVisibleDays ?? defaultVisibleDays;
  const showArrows = !fitsOnePage(days, maxVisibleDays);
  const { searchParams, setDate, clearDate } = useTournamentFilters();
  const dateParam = searchParams.get("date");
  const today = useToday();
  const listed = days?.flatMap((day) => parseDateParam(day) ?? []);
  const pickedDay = (param: string | null) => {
    const day = parseDateParam(param);
    return day && (!listed || listed.some((listedDay) => isSameDay(listedDay, day))) ? day : undefined;
  };
  const anchorFor = (param: string | null) => pickedDay(param) ?? parseDateParam(defaultDay) ?? today;
  const anchor = anchorFor(dateParam);
  const selected = deselectable ? pickedDay(dateParam) : anchor;
  const [pagedStart, setPagedStart] = useState<Date>();
  // Days this strip wrote to the URL that haven't landed yet, oldest first.
  const [pendingPicks, setPendingPicks] = useState<string[]>([]);
  const [seenDate, setSeenDate] = useState(dateParam);
  const daysKey = days?.join();
  const [seenDaysKey, setSeenDaysKey] = useState(daysKey);
  const pageFrom = pagedStart ?? anchor;
  const start = pageFrom && pageStart(pageFrom, visibleDays, listed);

  // A date set elsewhere (the calendar, a chip) turns whole pages from where the strip
  // was, so its days keep their place in the five-day pages rather than the picked day
  // jumping to the front. The strip's own picks are skipped: one that lands after a
  // quicker second page would otherwise pull the strip back. A strip limited to some
  // days has fixed pages already, so it just shows the page holding the new date.
  if (dateParam !== seenDate) {
    setSeenDate(dateParam);
    const ownPick = dateParam ? pendingPicks.indexOf(dateParam) : -1;
    const shownStart = pagedStart ?? anchorFor(seenDate);
    const picked = parseDateParam(dateParam);
    if (ownPick >= 0) {
      setPendingPicks(pendingPicks.slice(ownPick + 1));
    } else if (listed) {
      setPagedStart(undefined);
    } else if (shownStart) {
      const pages = picked ? Math.floor(differenceInCalendarDays(picked, shownStart) / visibleDays) : 0;
      setPagedStart(addDays(shownStart, pages * visibleDays));
    }
  }

  // A filter that adds or drops days moves the page boundaries, so a page the strip
  // was turned to may no longer hold the selected day.
  if (daysKey !== seenDaysKey) {
    setSeenDaysKey(daysKey);
    setPagedStart(undefined);
  }

  function pickDate(day: Date) {
    setPendingPicks((picks) => [...picks, formatDateParam(day)]);
    setDate(day);
  }

  // A strip that always has a day shows today when the URL has none. Once the
  // browser knows its own today, write that into the URL so the page lists the
  // day the strip shows.
  const selectToday = useEffectEvent((day: Date) => setDate(day));
  useEffect(() => {
    if (today && !deselectable && !defaultDay && !parseDateParam(dateParam)) {
      selectToday(today);
    }
  }, [dateParam, defaultDay, deselectable, today]);

  const slots = start ? stripDays(start, visibleDays, listed) : [];
  // A strip whose days all fit has nowhere to page to, so it draws just that page,
  // fixed in place, with no neighbours to drag in.
  const shownSlots = showArrows ? slots : slots.slice(visibleDays, visibleDays * 2);

  // Only a strip limited to some days runs out of pages.
  const hasPage = (step: number) => !start || shiftPage(start, step, listed) !== undefined;

  // Turning the page also selects its first day, so the selection stays leftmost.
  // With no day selected it only moves the strip, keeping every date listed.
  function page(step: number) {
    const next = start && shiftPage(start, step, listed);
    if (!next) {
      return;
    }
    setPagedStart(next);
    if (selected) {
      pickDate(next);
    }
  }

  const { rowRef, rowStyle, trackHandlers } = useDayDrag(visibleDays, page, hasPage);

  // Tapping the selected day again clears it when the strip is deselectable, else keeps it.
  function select(day: Date) {
    const tappedSelected = selected !== undefined && isSameDay(day, selected);
    if (tappedSelected && !deselectable) {
      return;
    }
    setPagedStart(start);
    if (tappedSelected) {
      clearDate();
    } else {
      pickDate(day);
    }
  }

  return { showArrows, visibleDays, selected, shownSlots, hasPage, page, select, rowRef, rowStyle, trackHandlers };
}
