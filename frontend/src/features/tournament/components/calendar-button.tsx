"use client";

import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import { cn } from "cn";

import { Button } from "@/components/primitives/button";
import { Calendar } from "@/components/primitives/calendar";
import { FilterButton } from "@/components/primitives/filter-button";
import { Modal } from "@/components/primitives/modal";
import { useCalendarPicker } from "@/features/tournament/hooks/use-calendar-picker";

interface CalendarButtonProps {
  // The pop-up's confirm button.
  submitLabel?: string;
  // The day shown while the URL has no date, when the page picks one itself.
  defaultDay?: string;
  // "YYYY-MM-DD" days to mark with a dot.
  eventDays?: string[];
  // Disables every day but the event days, and ignores a date in the URL that isn't one.
  onlyEventDays?: boolean;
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
  framed = false,
  className,
}: CalendarButtonProps) {
  const {
    searchParams,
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
  } = useCalendarPicker({ defaultDay, eventDays, onlyEventDays });

  const toggleProps = { "aria-label": "Calendar", onClick: openCalendar };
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
          onClick={submit}
        >
          {submitLabel}
        </Button>
      </Modal>
    </>
  );
}

export { CalendarButton };
