"use client";

import { addDays, differenceInCalendarDays, format, isSameDay } from "date-fns";
import { cn } from "cn";
import ChevronLeftOutlined from "@mui/icons-material/ChevronLeftOutlined";
import ChevronRightOutlined from "@mui/icons-material/ChevronRightOutlined";
import { useEffect, useEffectEvent, useState } from "react";

import { Button } from "@/components/primitives/button";
import { useDayDrag } from "@/features/tournament/hooks/use-day-drag";
import { useToday } from "@/features/tournament/hooks/use-today";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";
import { fitsOnePage, pageStart, shiftPage, stripDays } from "@/features/tournament/lib/strip-days";
import { useMediaQuery } from "@/lib/hooks/use-media-query";

const VISIBLE_DAYS = 5;
// A wide strip shows a full week from lg, Tailwind's laptop breakpoint.
const WIDE_VISIBLE_DAYS = 7;
const LAPTOP_QUERY = "(min-width: 64rem)";

const CHEVRON_COLOR = { dark: "text-white", light: "text-obsidian" };

type StripSurface = "dark" | "light";

interface DayButtonProps {
  day: Date;
  selected: Date | undefined;
  offScreen: boolean;
  surface: StripSurface;
  onSelect: (day: Date) => void;
}

function DayButton({ day, selected, offScreen, surface, onSelect }: DayButtonProps) {
  const isSelected = selected !== undefined && isSameDay(day, selected);

  return (
    <Button
      type="button"
      variant="text"
      aria-pressed={isSelected}
      aria-hidden={offScreen || undefined}
      tabIndex={offScreen ? -1 : undefined}
      onClick={() => onSelect(day)}
      className={cn(
        "h-auto min-w-0 flex-1 flex-col rounded-none px-1 pt-2.5 font-medium text-neutral-muted hover:bg-transparent after:h-0.5 after:w-full after:rounded-t-xs",
        {
          "font-semibold after:bg-accent-green": isSelected,
          "text-white": isSelected && surface === "dark",
          "text-obsidian": isSelected && surface === "light",
        },
      )}
    >
      {format(day, "MMM d")}
    </Button>
  );
}

interface WeekStripProps {
  // The day shown while the URL has no date, when the page picks one itself.
  defaultDay?: string;
  // Dark sits under the navbar on /tournaments; light sits in page content.
  surface?: StripSurface;
  // No day is selected until one is tapped, and tapping the selected day clears it,
  // so the page shows every date.
  deselectable?: boolean;
  // Seven days from lg instead of five, for a strip that spans the page rather than
  // a phone column.
  wide?: boolean;
  // "YYYY-MM-DD" days, earliest first. The strip shows only these instead of
  // every calendar day, and ignores a date in the URL that isn't one of them.
  days?: string[];
  // Shows at most this many days at a time, on every screen, overriding `wide`.
  // When every one of `days` fits, the arrows and the fade room for neighbouring
  // pages go, since there is nowhere to page to.
  maxVisibleDays?: number;
}

function WeekStrip({
  defaultDay,
  surface = "dark",
  deselectable = false,
  wide = false,
  days,
  maxVisibleDays,
}: WeekStripProps) {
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

  return (
    <div
      className={cn("flex h-12 items-center pt-0.75 font-manrope", {
        "justify-center px-1": showArrows,
        "bg-obsidian shadow-md": surface === "dark",
      })}
    >
      {showArrows && (
        <Button
          type="button"
          variant="text"
          size="icon"
          aria-label="Earlier days"
          disabled={!hasPage(-visibleDays)}
          onClick={() => page(-visibleDays)}
          className={cn("size-6 rounded-none hover:bg-transparent [&_svg]:size-6", CHEVRON_COLOR[surface])}
        >
          <ChevronLeftOutlined />
        </Button>
      )}
      {/* The padding is extra room past the visible days where the neighbouring
          pages fade in, so the days on show stay whole. The drag track sits inside
          it, so its width is still exactly one page. */}
      <div
        className={cn(
          "max-w-89.75 min-w-0 flex-1 overflow-hidden",
          {
            "px-3 mask-l-from-[calc(100%-0.75rem)] mask-r-from-[calc(100%-0.75rem)]": showArrows,
            "lg:max-w-123.25": wide && maxVisibleDays === undefined,
            "max-w-73": maxVisibleDays !== undefined && showArrows,
            "max-w-67": maxVisibleDays !== undefined && !showArrows,
          },
        )}
      >
        <div
          {...(showArrows ? trackHandlers : {})}
          className={cn("select-none", {
            "cursor-grab touch-pan-y active:cursor-grabbing": showArrows,
          })}
        >
          <div ref={rowRef} style={showArrows ? rowStyle : undefined} className="flex items-start">
            {shownSlots.map((day, i) =>
              day ? (
                <DayButton
                  key={day.toISOString()}
                  day={day}
                  selected={selected}
                  offScreen={showArrows && (i < visibleDays || i >= visibleDays * 2)}
                  surface={surface}
                  onSelect={select}
                />
              ) : (
                <span key={`blank-${i}`} aria-hidden className="min-w-0 flex-1" />
              ),
            )}
          </div>
        </div>
      </div>
      {showArrows && (
        <Button
          type="button"
          variant="text"
          size="icon"
          aria-label="Later days"
          disabled={!hasPage(visibleDays)}
          onClick={() => page(visibleDays)}
          className={cn("size-6 rounded-none hover:bg-transparent [&_svg]:size-6", CHEVRON_COLOR[surface])}
        >
          <ChevronRightOutlined />
        </Button>
      )}
    </div>
  );
}

export { WeekStrip };
