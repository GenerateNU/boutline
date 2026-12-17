import { render, screen } from "@testing-library/react";

import type { TournamentEvent } from "@/features/event/types/event";
import type { PoolStage } from "@/features/pool-stage/types/pool-stage";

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
  competitor_count: 0,
  status: "upcoming",
  start_time: "2026-10-19T08:00:00.000Z",
  started_at: null,
  completed_at: null,
  created_at: "2026-10-01T00:00:00.000Z",
  updated_at: "2026-10-01T00:00:00.000Z",
};

const POOL_STAGE: PoolStage = {
  id: "s1",
  event_id: "e1",
  max_competitor_per_pool: 7,
  status: "upcoming",
  start_time: null,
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
    render(<EventSettingsDetails event={EVENT} poolStage={null} />);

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
    render(<EventSettingsDetails event={{ ...EVENT, ...event }} poolStage={null} />);

    expect(labels.map(valueOf)).toEqual(labels.map(() => "Not set"));
  });

  it.each([
    { name: "the default when the event has no pool stage", poolStage: null, value: "10" },
    { name: "the pool stage's size", poolStage: POOL_STAGE, value: "7" },
    { name: "a size over the cap as the cap", poolStage: { ...POOL_STAGE, max_competitor_per_pool: 12 }, value: "10" },
  ])("shows $name as the max fencers per pool", ({ poolStage, value }) => {
    render(<EventSettingsDetails event={EVENT} poolStage={poolStage} />);

    expect(valueOf("Max Fencers per Pool")).toBe(value);
  });

  it("is view-only, with no controls", () => {
    render(<EventSettingsDetails event={EVENT} poolStage={null} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByText("Only tournament admins can change these settings.")).toBeInTheDocument();
  });
});
