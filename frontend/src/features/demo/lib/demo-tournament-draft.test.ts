import { EMPTY_TOURNAMENT_DRAFT, missingEventFields, missingTournamentFields, newEventDraft } from "@/app/admin/tournaments/new/tournament-draft-helpers";

import {
  CREATION_EVENT_COUNT,
  DEMO_EVENTS,
  DEMO_LOCATION,
  demoEventFields,
  demoTournamentFields,
  withDemoDraft,
} from "@/features/demo/lib/demo-tournament-draft";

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

  it.each([
    { taken: [], name: "Men's Épée" },
    { taken: ["Men's Épée"], name: "Men's Foil" },
    { taken: ["Men's Épée", "Men's Foil"], name: "Men's Sabre" },
    { taken: DEMO_EVENTS.map((event) => event.name), name: "Men's Épée" },
  ])("picks $name when $taken are taken", ({ taken, name }) => {
    expect(demoEventFields(taken).name).toBe(name);
  });
});

describe("withDemoDraft", () => {
  const NOW = new Date(2026, 11, 7);
  const SAVED = { ...EMPTY_TOURNAMENT_DRAFT, tournamentId: "t1", saved: true, name: "Old" };

  it("completes the tournament and its events, keeping the saved tournament id", () => {
    const draft = withDemoDraft(SAVED, NOW);

    expect(missingTournamentFields(draft)).toEqual([]);
    expect(draft.events).toHaveLength(CREATION_EVENT_COUNT);
    expect(draft.events.flatMap(missingEventFields)).toEqual([]);
    expect(draft).toMatchObject({
      tournamentId: "t1",
      saved: false,
      demoFencers: true,
      name: "Boutline Demo Open",
      date: "2026-12-14",
      visibility: "private",
    });
  });

  it("adds no duplicate events when run twice", () => {
    const twice = withDemoDraft(withDemoDraft(EMPTY_TOURNAMENT_DRAFT, NOW), NOW);

    expect(twice.events.map((event) => event.name)).toEqual(["Men's Épée", "Men's Foil"]);
  });

  it("keeps existing events and fills only the missing ones", () => {
    const existing = { ...newEventDraft("Men's Foil"), id: "mine" };

    const draft = withDemoDraft({ ...EMPTY_TOURNAMENT_DRAFT, events: [existing] }, NOW);

    expect(draft.events.map((event) => event.name)).toEqual(["Men's Foil", "Men's Épée"]);
    expect(draft.events[0].id).toBe("mine");
  });
});
