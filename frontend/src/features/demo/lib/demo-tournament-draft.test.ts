import { EMPTY_TOURNAMENT_DRAFT, missingEventFields, missingTournamentFields, newEventDraft } from "@/app/admin/tournaments/new/tournament-draft-helpers";

import { DEMO_LOCATION, demoEventFields, demoTournamentFields } from "@/features/demo/lib/demo-tournament-draft";

describe("demo tournament draft", () => {
  it("fills every field the creation form requires", () => {
    const tournament = { ...EMPTY_TOURNAMENT_DRAFT, ...demoTournamentFields(), location: DEMO_LOCATION };
    const event = { ...newEventDraft(), ...demoEventFields() };

    expect(missingTournamentFields(tournament)).toEqual([]);
    expect(missingEventFields(event)).toEqual([]);
  });

  it("starts a week after the given day", () => {
    const { date } = demoTournamentFields(new Date(2026, 11, 7));

    expect(date).toBe("2026-12-14");
  });
});
