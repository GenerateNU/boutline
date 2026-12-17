"use client";

import { format, isSameDay } from "date-fns";
import { cn } from "cn";
import ChevronLeftOutlined from "@mui/icons-material/ChevronLeftOutlined";
import ChevronRightOutlined from "@mui/icons-material/ChevronRightOutlined";

import { Button } from "@/components/primitives/button";
import { useWeekStrip } from "@/features/tournament/hooks/use-week-strip";
import { StripSurface } from "@/features/tournament/types/week-strip";

const CHEVRON_COLOR = { dark: "text-white", light: "text-obsidian" };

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
  const { showArrows, visibleDays, selected, shownSlots, hasPage, page, select, rowRef, rowStyle, trackHandlers } =
    useWeekStrip({ defaultDay, deselectable, wide, days, maxVisibleDays });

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
