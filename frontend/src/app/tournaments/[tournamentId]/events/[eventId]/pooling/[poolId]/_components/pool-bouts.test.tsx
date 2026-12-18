import { fireEvent, render, screen, within } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { fetchScoreHistory } from "@/features/scoring/services/fetch-score-history";
import { ScoringHistoryEntry } from "@/features/scoring/types/scoring";
import { poolTitle } from "@/features/pool/lib/pool-title";

import { PoolBouts } from "./pool-bouts";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));
jest.mock("../../../../../../../../features/scoring/services/fetch-score-history");

const fetchMock = jest.mocked(fetchScoreHistory);
const touch: ScoringHistoryEntry = {
  id: 1,
  kind: "touch",
  competitor_id: "",
  carded_competitor_id: null,
  points: 1,
  created_at: "2026-01-01T10:00:00Z",
  revoked_at: null,
  competitor_1_score: 5,
  competitor_2_score: 2,
};

const pool = buildPool({
  number: 1,
  strip: "Strip 3",
  fencers: [
    ["Yan", "Wang", "New York Fencers Club"],
    ["Caitlin", "Lee", "New York Fencers Club"],
    ["Claire", "Min", "Boston Fencing Club"],
  ],
  bouts: [
    [1, 2, 5, 2],
    [2, 3, 0, 0, "upcoming"],
    [3, 1, 5, 4],
  ],
});

function renderBouts() {
  render(<PoolBouts pool={pool} />);
}

function tap(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

const standings = () => screen.queryByRole("table", { name: `${poolTitle(pool)} standings` });
const card = () => screen.queryByRole("region", { name: "Pool bout" });
const hintHidden = () =>
  screen.getByText("Tap a square to see its bout").closest("p")?.getAttribute("aria-hidden") === "true";

describe("PoolBouts", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue([]);
  });

  it.each([
    ["nothing is tapped", () => {}, false],
    ["a bout is selected", () => tap("Wang, Yan vs Lee, Caitlin"), true],
  ])("keeps the standings and shows the card, not the tap hint, only when %s", (_, act, selected) => {
    renderBouts();
    act();

    expect(standings()).toBeInTheDocument();
    expect(hintHidden()).toBe(selected);
    expect(!!card()).toBe(selected);
  });

  it.each([
    { name: "a bout in this pool", boutId: pool.bouts[1].id, want: "Bout 2 of 3" },
    { name: "an unknown bout", boutId: "missing", want: null },
  ])("opens on $name linked with ?bout=", ({ boutId, want }) => {
    render(
      <PoolBouts pool={pool} initialBoutId={boutId} />,
    );

    const region = card();
    expect(region ? within(region).getByText(/^Bout \d of \d$/).textContent : null).toBe(want);
  });

  it("selects both mirrored cells and shows the finished bout", () => {
    renderBouts();
    tap("Wang, Yan vs Lee, Caitlin");

    expect(screen.getByRole("button", { name: "Wang, Yan vs Lee, Caitlin" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Lee, Caitlin vs Wang, Yan" })).toHaveAttribute("aria-pressed", "true");

    const region = within(card()!);
    expect(region.getByText("Bout 1 of 3")).toBeInTheDocument();
    expect(region.getByText("Final")).toBeInTheDocument();
    expect(region.getByText("3")).toBeInTheDocument();
  });

  it("shows an unfenced bout as upcoming", () => {
    renderBouts();
    tap("Lee, Caitlin vs Min, Claire");

    expect(within(card()!).getByText("Upcoming")).toBeInTheDocument();
  });

  it.each([
    ["tapping the selected bout again", () => tap("Wang, Yan vs Lee, Caitlin")],
    ["All bouts", () => fireEvent.click(screen.getByRole("button", { name: "All bouts" }))],
  ])("clears the selection, hides the card and brings the hint back on %s", (_, deselect) => {
    renderBouts();
    tap("Wang, Yan vs Lee, Caitlin");
    deselect();

    expect(card()).not.toBeInTheDocument();
    expect(standings()).toBeInTheDocument();
    expect(hintHidden()).toBe(false);
    expect(screen.getByRole("button", { name: "Wang, Yan vs Lee, Caitlin" })).toHaveAttribute("aria-pressed", "false");
  });

  it("shows each fencer's name without linking it", () => {
    renderBouts();
    tap("Wang, Yan vs Lee, Caitlin");

    expect(within(card()!).getByText("Yan Wang")).toBeInTheDocument();
    expect(within(card()!).getByText("Caitlin Lee")).toBeInTheDocument();
    expect(within(card()!).queryByRole("link")).not.toBeInTheDocument();
  });

  it.each(["Wang, Yan vs Lee, Caitlin", "Lee, Caitlin vs Min, Claire"])(
    "offers no way to referee %s, since refereeing starts from the admin pool page",
    (bout) => {
      renderBouts();
      tap(bout);

      expect(within(card()!).queryByRole("link", { name: "Referee bout" })).not.toBeInTheDocument();
      expect(within(card()!).queryByRole("button", { name: "Referee bout" })).not.toBeInTheDocument();
    },
  );

  it("shows the shown bout's score history outside the live region", async () => {
    fetchMock.mockResolvedValue([{ ...touch, competitor_id: pool.bouts[0].competitor_1_id }]);
    renderBouts();
    tap("Wang, Yan vs Lee, Caitlin");

    const list = await screen.findByRole("list", { name: "Score history" });
    expect(within(list).getByText("5 - 2")).toBeInTheDocument();
    expect(list.closest("[aria-live]")).toHaveAttribute("aria-live", "off");
    expect(card()!.closest("[aria-live]")).toHaveAttribute("aria-live", "polite");
    expect(fetchMock).toHaveBeenCalledWith(pool.bouts[0].id, expect.any(AbortSignal));
  });

  it("drops the score history once the bout is closed", async () => {
    fetchMock.mockResolvedValue([{ ...touch, competitor_id: pool.bouts[0].competitor_1_id }]);
    renderBouts();
    tap("Wang, Yan vs Lee, Caitlin");
    await screen.findByRole("list", { name: "Score history" });

    tap("Wang, Yan vs Lee, Caitlin");

    expect(screen.queryByRole("list", { name: "Score history", hidden: true })).toBeNull();
  });

  it("shows nothing recorded for an upcoming bout without a request", () => {
    renderBouts();
    tap("Lee, Caitlin vs Min, Claire");

    expect(screen.getByText("Nothing recorded yet.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
