import {
  fencerCreateBody,
  fencerProblems,
  matchEventId,
  missingFencerFields,
  newFencerDraft,
  type EventOption,
  type FencerDraft,
} from "@/features/competitor/lib/fencer-draft";
import type { ImportedCompetitor } from "@/types/competitor-import";

const EVENTS: EventOption[] = [
  { id: "e1", name: "Y14 Foil" },
  { id: "e2", name: "Div II Epee" },
];

const COMPETITOR: ImportedCompetitor = {
  firstName: " Lee ",
  lastName: "Kiefer",
  memberNumber: " 100234501 ",
  club: " Boston FC ",
  division: " New England ",
  country: "USA",
  birthdate: "2011-03-14",
  gender: "female",
  rating: "C",
  ratingYear: 2024,
  event: "Y14 Foil",
};

function draft(id: string, overrides: Partial<FencerDraft> = {}): FencerDraft {
  return { ...COMPETITOR, gender: "F", id, eventId: "e1", ...overrides };
}

describe("newFencerDraft", () => {
  it.each([
    { gender: "female", want: "F" },
    { gender: "robot", want: "" },
  ])("normalizes gender $gender", ({ gender, want }) => {
    expect(newFencerDraft({ ...COMPETITOR, gender }, "e1")).toMatchObject({
      gender: want,
      eventId: "e1",
    });
  });
});

describe("matchEventId", () => {
  it.each([
    { name: "y14 foil", want: "e1" },
    { name: "  DIV II EPEE ", want: "e2" },
    { name: "Saber", want: "" },
    { name: "", want: "" },
  ])("matches $name", ({ name, want }) => {
    expect(matchEventId(EVENTS, name)).toBe(want);
  });
});

describe("missingFencerFields", () => {
  it("lists blank required fields in order", () => {
    expect(
      missingFencerFields(
        draft("a", { lastName: " ", firstName: "", division: "" }),
      ),
    ).toEqual(["firstName", "lastName", "division"]);
  });
});

describe("fencerProblems", () => {
  it.each([
    { name: "complete", drafts: [draft("a")], want: {} },
    {
      name: "missing fields",
      drafts: [draft("a", { firstName: "", birthdate: "" })],
      want: { a: ["Missing first name, birth date"] },
    },
    {
      name: "blank event",
      drafts: [draft("a", { eventId: "", event: " " })],
      want: { a: ["Missing event"] },
    },
    {
      name: "unknown event",
      drafts: [draft("a", { eventId: "", event: " Saber " })],
      want: { a: ["No event named “Saber”"] },
    },
    {
      name: "listed twice in one event",
      drafts: [draft("a"), draft("b")],
      want: { b: ["Listed twice for Y14 Foil"] },
    },
    {
      name: "same member in two events",
      drafts: [draft("a"), draft("b", { eventId: "e2" })],
      want: {},
    },
    {
      name: "a failed save is not a problem",
      drafts: [draft("a", { error: "boom" })],
      want: {},
    },
  ])("$name", ({ drafts, want }) => {
    expect(Object.fromEntries(fencerProblems(drafts, EVENTS, []))).toEqual(
      want,
    );
  });

  it("flags a member already registered in that event only", () => {
    const registered = [{ eventId: "e1", memberNumber: "100234501" }];

    expect(
      Object.fromEntries(
        fencerProblems(
          [draft("a"), draft("b", { eventId: "e2" })],
          EVENTS,
          registered,
        ),
      ),
    ).toEqual({
      a: ["Already in Y14 Foil"],
    });
  });
});

describe("fencerCreateBody", () => {
  it.each([
    {
      name: "trims and reduces the rating year",
      overrides: {},
      want: {
        eventId: "e1",
        firstName: "Lee",
        lastName: "Kiefer",
        team: "Boston FC",
        primaryClub: "Boston FC",
        gender: "F",
        birthdate: "2011-03-14",
        division: "New England",
        rating: "C",
        ratingYear: 24,
        memberNumber: "100234501",
      },
    },
    {
      name: "defaults a blank rating to U",
      overrides: { rating: "", ratingYear: undefined },
      want: { rating: "U", ratingYear: undefined },
    },
  ] as const)("$name", ({ overrides, want }) => {
    expect(fencerCreateBody(draft("a", overrides))).toMatchObject(want);
  });
});
