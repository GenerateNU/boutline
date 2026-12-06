"use client";

import { useSearchParams } from "next/navigation";

import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { TimeGroupList } from "@/components/primitives/time-group";
import { CalendarButton } from "@/features/tournament/components/calendar-button";
import { FilterSheet } from "@/features/tournament/components/filter-sheet";
import { SearchForm } from "@/features/tournament/components/search-form";
import { TournamentCardSkeleton } from "@/features/tournament/components/tournament-card-skeleton";
import { TournamentListHeading } from "@/features/tournament/components/tournament-list-heading";
import { stateName } from "@/features/location/lib/us-states";
import { statusLabels } from "@/features/tournament/components/tournament-status-badge";
import { countryName } from "@/features/tournament/lib/country-name";
import { formatDateLabel } from "@/features/tournament/lib/date-param";
import { parseTournamentFilters } from "@/features/tournament/lib/tournament-filters";

const CARDS = Array.from({ length: 5 }, (_, index) => index);

// Mirrors TournamentBrowser's layout so the page doesn't jump when results arrive.
// The date strip isn't drawn here: the page renders the real one above this.
function TournamentBrowserSkeleton() {
  const searchParams = useSearchParams();
  const { status, date, search, club, country, state, near, radiusMi, nearLabel } =
    parseTournamentFilters(Object.fromEntries(searchParams));
  // Must match TournamentBrowser's chips exactly, or the row changes shape when
  // the real results arrive.
  const activeFilters = [
    { param: "date", name: "Date", value: date && formatDateLabel(date, "MMM d") },
    { param: "status", name: "Status", value: status && statusLabels[status] },
    { param: "state", name: "State", value: state && stateName(state) },
    {
      param: ["near", "radius_mi", "near_label"],
      name: "Within",
      value: near ? `${radiusMi} mi of ${nearLabel ?? "me"}` : undefined,
    },
    { param: "club", name: "Club", value: club },
    { param: "country", name: "Country", value: country && countryName(country) },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <span role="status" className="sr-only">
        Loading tournaments
      </span>
      <div className="mx-auto flex w-full max-w-mobile flex-1 flex-col bg-background pb-5 font-manrope lg:max-w-none lg:px-5">
        {/* Phones: search above heading. */}
        <TournamentListHeading date={date} className="lg:pt-3.5" />

        <div className="flex items-center gap-2.5 px-5 pt-3.5 pb-2.5 max-lg:order-first lg:max-w-mobile lg:pt-2.5">
          <SearchForm
            action="/tournaments"
            label="Search tournaments"
            placeholder="Search tournaments and clubs"
            defaultValue={search}
          />
          <FilterSheet visibility="public" />
          <CalendarButton framed submitLabel="Show Tournaments" className="hidden lg:inline-flex" />
        </div>

        <ActiveFilterChips className="px-5 pb-2.5 max-lg:order-first" filters={activeFilters} />

        <TimeGroupList aria-hidden className="gap-5 px-5 pt-2.5">
          {CARDS.map((index) => (
            <li key={index}>
              <TournamentCardSkeleton />
            </li>
          ))}
        </TimeGroupList>
      </div>
    </div>
  );
}

export { TournamentBrowserSkeleton };
