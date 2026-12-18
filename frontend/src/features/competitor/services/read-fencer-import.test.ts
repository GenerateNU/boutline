import { readFencerImport } from "@/features/competitor/services/read-fencer-import";
import { listEventCompetitors } from "@/features/competitor/services/list-event-competitors";
import type { Competitor } from "@/features/competitor/types/competitor";

jest.mock("./list-event-competitors");

// jsdom's Blob lacks text(), which every browser has.
Blob.prototype.text ??= function (this: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(this);
  });
};

const listMock = jest.mocked(listEventCompetitors);

const EVENTS = [
  { id: "e1", name: "Y14 Foil" },
  { id: "e2", name: "Div II Epee" },
];

const FILE = new File(
  [
    [
      "First Name,Last Name,Member #,Event",
      "Maria,Alvarez,1,y14 foil",
      "Lily,Chen,2,Div II Epee",
      "Kate,Obrien,3,Saber",
      ",,,Y14 Foil",
      "Maria,Alvarez,1,Y14 Foil",
    ].join("\n"),
  ],
  "registrations.csv",
  { type: "text/csv" },
);

describe("readFencerImport", () => {
  beforeEach(() => {
    listMock.mockImplementation(async (_tournamentId, eventId) => [
      { id: `c-${eventId}`, eventId, memberNumber: "9" } as Competitor,
    ]);
  });

  afterEach(() => {
    listMock.mockReset();
  });

  it.each([
    {
      name: "matches each row's event by name",
      fixedEvent: undefined,
      wantEventIds: ["e1", "e2", ""],
      wantSkipped: 2,
      wantRequested: ["e1", "e2"],
    },
    {
      name: "sends every row to the fixed event",
      fixedEvent: EVENTS[1],
      wantEventIds: ["e2", "e2", "e2"],
      wantSkipped: 2,
      wantRequested: ["e2"],
    },
  ])(
    "$name",
    async ({ fixedEvent, wantEventIds, wantSkipped, wantRequested }) => {
      const result = await readFencerImport(FILE, {
        tournamentId: "t1",
        events: EVENTS,
        fixedEvent,
      });

      expect(result.drafts.map((draft) => draft.eventId)).toEqual(wantEventIds);
      expect(result.skipped).toBe(wantSkipped);
      expect(listMock.mock.calls.map(([, eventId]) => eventId)).toEqual(
        wantRequested,
      );
      expect(result.registered.map((competitor) => competitor.eventId)).toEqual(
        wantRequested,
      );
    },
  );

  it("throws a file-level parse error", async () => {
    const notCsv = new File(["x"], "registrations.txt");

    await expect(
      readFencerImport(notCsv, { tournamentId: "t1", events: EVENTS }),
    ).rejects.toThrow(".csv");
  });
});
