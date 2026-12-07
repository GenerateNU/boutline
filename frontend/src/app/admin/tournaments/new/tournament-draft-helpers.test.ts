import { EVENT_FIELD_LABELS, eventTitle, isBlankEvent, missingEventFields, newEventDraft } from "./tournament-draft-helpers";

describe("missingEventFields", () => {
  it.each([
    {
      name: "lists every empty required field of a new card",
      patch: {},
      want: ["name", "date", "time", "weapon", "genderMix", "ageCategory", "ratingLevel", "qualifier"],
    },
    {
      name: "treats whitespace as empty",
      patch: { name: "  ", date: "2026-11-20", time: "09:00", weapon: "foil", genderMix: "female", ageCategory: "Y14", ratingLevel: "Open", qualifier: "No" },
      want: ["name"],
    },
    {
      name: "is empty once everything is filled",
      patch: { name: "Y14 Foil", date: "2026-11-20", time: "09:00", weapon: "foil", genderMix: "female", ageCategory: "Y14", ratingLevel: "Open", qualifier: "No" },
      want: [],
    },
  ])("$name", ({ patch, want }) => {
    expect(missingEventFields({ ...newEventDraft(), ...patch })).toEqual(want);
  });
});

describe("eventTitle", () => {
  it.each([
    { name: "Y14 Foil", want: "Y14 Foil" },
    { name: "  ", want: "Event 3" },
  ])("calls a card named \"$name\" $want", ({ name, want }) => {
    expect(eventTitle(newEventDraft(name), 2)).toBe(want);
  });
});

describe("isBlankEvent", () => {
  it.each([
    { case: "a new event", patch: {}, blank: true },
    { case: "one with a name", patch: { name: "Y14 Foil" }, blank: false },
    { case: "one with a weapon picked", patch: { weapon: "foil" }, blank: false },
    { case: "one already sent", patch: { eventId: "e1" }, blank: false },
  ])("$case is blank: $blank", ({ patch, blank }) => {
    expect(isBlankEvent({ ...newEventDraft(), ...patch })).toBe(blank);
  });
});

describe("EVENT_FIELD_LABELS", () => {
  it("labels every required field", () => {
    expect(Object.keys(EVENT_FIELD_LABELS).sort()).toEqual(Object.keys(newEventDraft()).filter((key) => !["id", "saved"].includes(key)).sort());
  });
});
