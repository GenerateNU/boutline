import { fireEvent, render, screen, within } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { poolTitle } from "../../_services/pool-title";

import { PoolBouts } from "./pool-bouts";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));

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
});
