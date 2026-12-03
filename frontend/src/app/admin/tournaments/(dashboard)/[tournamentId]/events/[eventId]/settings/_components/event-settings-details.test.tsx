import { render, screen } from "@testing-library/react";

import type { TournamentEvent } from "@/features/event/types/event";

import { EventSettingsDetails } from "./event-settings-details";

const EVENT: TournamentEvent = {
  id: "e1",
  tournament_id: "t1",
  format: "pool_then_direct_elimination",
  name: "Div I-A Junior Mixed Foil",
  type: "individual",
  weapon: "foil",
  gender: "other",
  age_category: "junior",
  rating_limit: "c_and_under",
  qualifier: false,
  status: "upcoming",
  start_time: "2026-10-19T08:00:00.000Z",
  started_at: null,
  completed_at: null,
  created_at: "2026-10-01T00:00:00.000Z",
  updated_at: "2026-10-01T00:00:00.000Z",
};

function valueOf(label: string) {
  return screen.getByText(label, { selector: "dt" }).nextElementSibling?.textContent;
}

describe("EventSettingsDetails", () => {
  it("shows each setting's value", () => {
    render(<EventSettingsDetails event={EVENT} />);

    expect(
      ["Type of Event", "Date", "Time", "Weapon", "Gender Mix", "Age Category", "Event Format", "Rating Level"].map(
        valueOf,
      ),
    ).toEqual([
      "Individual",
      "Oct 19, 2026",
      "8:00 AM",
      "Foil",
      "Mixed",
      "Junior (Under 20)",
      "Pools into Direct Elimination",
      "Division II (C & under)",
    ]);
  });

  it.each([
    { name: "a cleared type", event: { type: null }, labels: ["Type of Event"] },
    { name: "a cleared age category", event: { age_category: null }, labels: ["Age Category"] },
    { name: "no start time", event: { start_time: null }, labels: ["Date", "Time"] },
  ] as const)("shows Not set for $name", ({ event, labels }) => {
    render(<EventSettingsDetails event={{ ...EVENT, ...event }} />);

    expect(labels.map(valueOf)).toEqual(labels.map(() => "Not set"));
  });

  it("is view-only, with no controls", () => {
    render(<EventSettingsDetails event={EVENT} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByText("Only tournament admins can change these settings.")).toBeInTheDocument();
  });
});
