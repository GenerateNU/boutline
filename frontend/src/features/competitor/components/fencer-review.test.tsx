import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { FencerReview } from "@/features/competitor/components/fencer-review";
import type { EventOption, FencerDraft } from "@/features/competitor/lib/fencer-draft";
import type { CompetitorCreateBody } from "@/features/competitor/services/create-competitor";
import type { FencerImport } from "@/features/competitor/services/read-fencer-import";
import { apiRequest } from "../../../services/api-request";

const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh }) }));
jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const mockApiRequest = jest.mocked(apiRequest);

const EVENTS: EventOption[] = [
  { id: "e1", name: "Y14 Foil" },
  { id: "e2", name: "Div II Epee" },
];

function draft(id: string, patch: Partial<FencerDraft> = {}): FencerDraft {
  return {
    id,
    eventId: "e1",
    firstName: "Lee",
    lastName: `Fencer${id}`,
    memberNumber: `100${id}`,
    club: "Boston FC",
    division: "Division I-A",
    country: "USA",
    birthdate: "2011-03-14",
    gender: "F",
    rating: "C",
    ratingYear: 2024,
    event: "Y14 Foil",
    ...patch,
  };
}

function renderReview(
  drafts: FencerDraft[],
  extra: Partial<FencerImport> = {},
  onDone = jest.fn(),
  fixedEvent?: EventOption,
) {
  render(
    <Toaster>
      <FencerReview
        tournamentId="t1"
        fencerImport={{ drafts, skipped: 0, registered: [], ...extra }}
        events={fixedEvent ? [fixedEvent] : EVENTS}
        fixedEvent={fixedEvent}
        onSavingChange={jest.fn()}
        onBack={jest.fn()}
        onDone={onDone}
      />
    </Toaster>,
  );
  return onDone;
}

function requestBodies() {
  return mockApiRequest.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
}

describe("FencerReview", () => {
  beforeEach(() => {
    mockApiRequest.mockReset();
    mockRefresh.mockReset();
  });

  it.each([
    {
      name: "fencers in two events",
      drafts: [draft("1"), draft("2", { eventId: "e2" }), draft("3")],
      summary: "3 fencers · 2 events · 2 rows skipped",
      headings: ["Y14 Foil", "Div II Epee"],
    },
    {
      name: "an unmatched fencer, which isn't counted as an event",
      drafts: [draft("1"), draft("2", { eventId: "", event: "Saber" })],
      summary: "2 fencers · 1 event · 2 rows skipped",
      headings: ["Y14 Foil", "No matching event"],
    },
  ])("summarises $name", ({ drafts, summary, headings }) => {
    renderReview(drafts, { skipped: 2 });

    expect(screen.getByText(summary)).toBeInTheDocument();
    for (const name of headings) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
  });

  it.each([
    ["a missing birth date", { birthdate: "" }, [], "Missing birth date"],
    ["no matching event", { eventId: "", event: "Saber" }, [], "No event named “Saber”"],
    ["an already registered member", {}, [{ eventId: "e1", memberNumber: "1001" }], "Already in Y14 Foil"],
  ])("flags %s", (_, patch, registered, message) => {
    renderReview([draft("1", patch)], { registered: registered as FencerImport["registered"] });

    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it("on an event dashboard, blocks Add for a fencer the CSV lists for another event", () => {
    renderReview([draft("1"), draft("2", { event: "Div II Epee" })], {}, jest.fn(), EVENTS[0]);

    expect(screen.getByText("Listed for “Div II Epee”, not Y14 Foil")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add 2 fencers" })).toBeDisabled();
  });

  it("shows a fencer's rating with a two-digit year", () => {
    renderReview([draft("1")]);

    expect(screen.getByText("Boston FC · C24 · #1001")).toBeInTheDocument();
  });

  it("groups fencers without a matching event last", () => {
    renderReview([draft("1", { eventId: "", event: "Saber" }), draft("2")]);

    const titles = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(titles).toEqual(["Y14 Foil", "No matching event"]);
  });

  it("enables Add only once the flagged fencer is removed", () => {
    renderReview([draft("1"), draft("2", { birthdate: "" })]);

    expect(screen.getByRole("button", { name: "Add 2 fencers" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Remove Fencer2, Lee" }));

    expect(screen.getByRole("button", { name: "Add 1 fencer" })).toBeEnabled();
  });

  it("clears Missing birth date once the fencer is edited", () => {
    renderReview([draft("1", { birthdate: "" })]);
    expect(screen.getByText("Missing birth date")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Fencer1, Lee" }));
    fireEvent.click(screen.getByLabelText(/^Birth date/));
    fireEvent.click(document.querySelector(`[data-day="${new Date().toLocaleDateString()}"]`)!);
    fireEvent.click(screen.getByRole("button", { name: "Choose Date" }));

    expect(screen.queryByText("Missing birth date")).not.toBeInTheDocument();
  });

  it.each([
    ["all added with rows skipped", 3, { created: [{}, {}], failed: [] }, "Added 2 fencers. Skipped 3 rows."],
  ])("toasts and finishes when %s", async (_, skipped, result, text) => {
    mockApiRequest.mockResolvedValue(result);
    const onDone = renderReview([draft("1"), draft("2")], { skipped });

    fireEvent.click(screen.getByRole("button", { name: "Add 2 fencers" }));

    expect(await screen.findByText(text)).toBeInTheDocument();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });

  it("keeps a failed fencer with its error while the rest leave", async () => {
    mockApiRequest.mockResolvedValue({ created: [{}], failed: [{ index: 1, message: "Member already registered" }] });
    const onDone = renderReview([draft("1"), draft("2")], { skipped: 1 });

    fireEvent.click(screen.getByRole("button", { name: "Add 2 fencers" }));

    expect(await screen.findByText("Added 1 fencer. Skipped 1 row. 1 couldn't be added.")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Fencer1, Lee" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "Fencer2, Lee" })).getByText("Member already registered")).toBeVisible();
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it("sends every fencer in one batch request, in group order", async () => {
    mockApiRequest.mockResolvedValue({ created: [{}, {}, {}], failed: [] });
    renderReview([draft("1"), draft("2", { eventId: "e2" }), draft("3")]);

    fireEvent.click(screen.getByRole("button", { name: "Add 3 fencers" }));

    await waitFor(() => expect(mockApiRequest).toHaveBeenCalledTimes(1));
    expect(mockApiRequest.mock.calls[0][0]).toBe("/competitors/batch-create");
    const [body] = requestBodies();
    expect(body.tournamentId).toBe("t1");
    expect(body.competitors.map(({ eventId, memberNumber }: CompetitorCreateBody) => [eventId, memberNumber])).toEqual([
      ["e1", "1001"],
      ["e1", "1003"],
      ["e2", "1002"],
    ]);
  });

  it("checks what an unconfirmed save added before letting it be sent again", async () => {
    mockApiRequest.mockRejectedValueOnce(new Error("Request timed out"));
    const onDone = renderReview([draft("1", { memberNumber: "" }), draft("2", { memberNumber: "" })]);

    fireEvent.click(screen.getByRole("button", { name: "Add 2 fencers" }));

    expect(await screen.findByText("Couldn't confirm the fencers were added: Request timed out")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add 2 fencers" })).not.toBeInTheDocument();

    // The save did go through for Fencer1.
    const saved = { eventId: "e1", firstName: "Lee", lastName: "Fencer1", birthdate: "2011-03-14", memberNumber: null };
    mockApiRequest.mockResolvedValueOnce({ data: [saved], total: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Check what was added" }));

    expect(
      await within(screen.getByRole("group", { name: "Fencer1, Lee" })).findByText("Already in Y14 Foil"),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Add 2 fencers" })).toBeDisabled();
    expect(mockApiRequest).toHaveBeenCalledTimes(2);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });
});
