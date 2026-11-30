import { fireEvent, render, screen, within } from "@testing-library/react";

import { buildPool } from "@/features/pool/fixtures/build-pool";
import { poolTitle } from "../../_services/pool-title";

import { PoolBouts } from "./pool-bouts";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));

const fencersPath = "/tournaments/t/events/e/fencers";
const boutsPath = "/tournaments/t/events/e/bout";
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

function renderBouts(canReferee = false) {
  render(<PoolBouts pool={pool} fencersPath={fencersPath} boutsPath={boutsPath} canReferee={canReferee} />);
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
      <PoolBouts pool={pool} fencersPath={fencersPath} boutsPath={boutsPath} canReferee={false} initialBoutId={boutId} />,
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

  it("links each fencer to the fencers page", () => {
    renderBouts();
    tap("Wang, Yan vs Lee, Caitlin");

    expect(within(card()!).getByRole("link", { name: "Yan Wang" })).toHaveAttribute("href", fencersPath);
  });

  it.each([
    ["staff", true, `${boutsPath}/pool-1-bout-1/referee`],
    ["spectators", false, null],
  ])("links the tapped bout to the referee screen for %s only", (_, canReferee, href) => {
    renderBouts(canReferee);
    tap("Wang, Yan vs Lee, Caitlin");

    const link = within(card()!).queryByRole("link", { name: "Referee bout" });
    expect(link?.getAttribute("href") ?? null).toBe(href);
  });

  it("asks how to referee a bout that hasn't ended", async () => {
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ referee_mode: null }) })) as unknown as typeof fetch;
    renderBouts(true);
    tap("Lee, Caitlin vs Min, Claire");

    fireEvent.click(within(card()!).getByRole("button", { name: "Referee bout" }));

    expect(await screen.findByRole("dialog", { name: "Referee bout" })).toBeInTheDocument();
  });
});
