import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { FencerReview } from "@/features/competitor/components/fencer-review";
import type { EventOption, FencerDraft } from "@/features/competitor/lib/fencer-draft";
import type { FencerImport } from "@/features/competitor/services/readFencerImport";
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

function renderReview(drafts: FencerDraft[], extra: Partial<FencerImport> = {}, onDone = jest.fn()) {
  render(
    <Toaster>
      <FencerReview
        fencerImport={{ drafts, skipped: 0, registered: [], ...extra }}
        events={EVENTS}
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

  it("keeps a failed fencer with its error while the rest leave", async () => {
    mockApiRequest.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("Member already registered"));
    const onDone = renderReview([draft("1"), draft("2")]);

    fireEvent.click(screen.getByRole("button", { name: "Add 2 fencers" }));

    expect(await screen.findByText("Member already registered")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Fencer1, Lee" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "Fencer2, Lee" })).getByText("Member already registered")).toBeVisible();
    expect(requestBodies().map(({ eventId, memberNumber }) => [eventId, memberNumber])).toEqual([
      ["e1", "1001"],
      ["e1", "1002"],
    ]);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([
    ["all added", 0, "Added 2 fencers."],
    ["rows skipped", 3, "Added 2 fencers. Skipped 3 rows."],
  ])("toasts when %s and finishes", async (_, skipped, text) => {
    mockApiRequest.mockResolvedValue({});
    const onDone = renderReview([draft("1"), draft("2")], { skipped });

    fireEvent.click(screen.getByRole("button", { name: "Add 2 fencers" }));

    expect(await screen.findByText(text)).toBeInTheDocument();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });

  it("toasts how many couldn't be added", async () => {
    mockApiRequest.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("Nope"));
    renderReview([draft("1"), draft("2")], { skipped: 1 });

    fireEvent.click(screen.getByRole("button", { name: "Add 2 fencers" }));

    expect(await screen.findByText("Added 1 fencer. Skipped 1 row. 1 couldn't be added.")).toBeInTheDocument();
  });
});
