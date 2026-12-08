import { DEMO_FENCERS } from "@/features/demo/lib/demo-fencers";
import { DEMO_EVENT_NAME } from "@/features/demo/lib/demo-tournament-draft";

const HEADER = "Last Name,First Name,Member #,Club,Division,Country,Birth Date,Gender,Rating,Event";

// One row per fencer per event.
export function demoCompetitorsCsv(eventNames: string[] = [DEMO_EVENT_NAME]): string {
  const rows = eventNames.flatMap((eventName) =>
    DEMO_FENCERS.map((fencer) =>
      [
        fencer.lastName,
        fencer.firstName,
        fencer.memberNumber,
        fencer.club,
        fencer.division,
        fencer.country,
        fencer.birthdate,
        fencer.gender,
        `${fencer.rating}${fencer.ratingYear % 100}`,
        eventName,
      ].join(","),
    ),
  );
  return `${[HEADER, ...rows].join("\n")}\n`;
}

export const DEMO_COMPETITORS_CSV = demoCompetitorsCsv();
