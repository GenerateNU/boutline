"use client";

import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import { cn } from "cn";
import { isSameDay } from "date-fns";
import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Calendar } from "@/components/primitives/calendar";
import { FilterButton } from "@/components/primitives/filter-button";
import { Modal } from "@/components/primitives/modal";
import { useToday } from "@/features/tournament/hooks/use-today";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { parseDateParam } from "@/features/tournament/lib/date-param";

interface CalendarButtonProps {
  // The pop-up's confirm button; unused when inline.
  submitLabel?: string;
  // The day shown while the URL has no date, when the page picks one itself.
  defaultDay?: string;
  // "YYYY-MM-DD" days to mark with a dot.
  eventDays?: string[];
  // Disables every day but the event days, and ignores a date in the URL that isn't one.
  onlyEventDays?: boolean;
  // Opens as a card below its row instead of a pop-up, and a tap picks the day
  // straight away. The parent row must be `flex-wrap` so the card takes a line.
  inline?: boolean;
  // Drawn as an outlined FilterButton, pressed while a day is picked, to sit beside
  // a filter button in a search row.
  framed?: boolean;
  // Goes on the toggle, e.g. to show it only at some breakpoints.
  className?: string;
}

function CalendarButton({
  submitLabel = "Show",
  defaultDay,
  eventDays = [],
  onlyEventDays = false,
  inline = false,
  framed = false,
  className,
}: CalendarButtonProps) {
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

  const toggleProps = {
    "aria-label": "Calendar",
    "aria-expanded": inline ? open : undefined,
    onClick: open && inline ? () => setOpen(false) : openCalendar,
  };
  const toggle = framed ? (
    <FilterButton {...toggleProps} active={searchParams.has("date")} className={className}>
      <CalendarTodayOutlined aria-hidden />
    </FilterButton>
  ) : (
    <Button
      type="button"
      variant="text"
      size="icon"
      {...toggleProps}
      className={cn("-m-2 text-obsidian [&_svg]:size-6", className)}
    >
      <CalendarTodayOutlined />
    </Button>
  );

  if (inline) {
    return (
      <>
        {toggle}
        {open && (
          <div className="basis-full rounded-xl border border-outline bg-background p-3 shadow-md">
            <Calendar
              mode="single"
              required
              today={today}
              modifiers={modifiers}
              disabled={(day) => !isPickable(day)}
              month={month}
              onMonthChange={setMonth}
              selected={draft}
              onSelect={(day) => {
                setDate(day);
                setOpen(false);
              }}
            />
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {toggle}
      <Modal open={open} onOpenChange={setOpen} title="Calendar">
        <Calendar
          mode="single"
          required
          today={today}
          modifiers={modifiers}
          disabled={(day) => !isPickable(day)}
          month={month}
          onMonthChange={setMonth}
          selected={draft}
          onSelect={setDraft}
        />
        <Button
          type="button"
          className="w-full rounded-lg"
          onClick={() => {
            if (draft) {
              setDate(draft);
            }
            setOpen(false);
          }}
        >
          {submitLabel}
        </Button>
      </Modal>
    </>
  );
}

export { CalendarButton };
