import { fireEvent, render, screen, within } from "@testing-library/react";

import { FencerList } from "@/features/competitor/components/fencer-list";
import { TournamentEvent } from "@/features/event/types/event";
import { installFakeIntersectionObserver } from "@/lib/hooks/fixtures/fake-intersection-observer";
import { apiRequest } from "@/services/api-request";
import { Competitor } from "@/types/competitor";

jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

function competitor(id: string, eventId: string, firstName: string, lastName = "Wang"): Competitor {
  return {
    id,
    eventId,
    tournamentId: "t1",
    firstName,
    lastName,
    rating: "A",
    ratingYear: 26,
    team: "NYAC Fencing",
    checkedInAt: null,
    gender: "M",
    birthdate: "2008-03-14",
    division: "Metro NYC",
  };
}

function event(id: string, name: string, status: TournamentEvent["status"], startTime: string): TournamentEvent {
  return {
    id,
    tournament_id: "t1",
    format: "pool_then_direct_elimination",
    name,
    type: "individual",
    weapon: null,
    gender: null,
    age_category: null,
    rating_limit: null,
    qualifier: false,
    status,
    start_time: startTime,
    started_at: null,
    completed_at: null,
    created_at: startTime,
    updated_at: startTime,
  };
}

const YAN_SABRE = competitor("yan-sabre", "sabre", "Yan");
const YAN_EPEE = competitor("yan-epee", "epee", "yan");
// Same birthdate and gender, different person.
const YANG_FOIL = competitor("yang-foil", "foil", "Yang");
const EVENTS = [
  event("epee", "Cadet Men's Épée", "ended", "2026-12-05T09:00:00Z"),
  event("sabre", "Cadet Men's Sabre", "active", "2026-12-06T13:30:00Z"),
  event("foil", "Cadet Men's Foil", "upcoming", "2026-12-06T08:00:00Z"),
];

// Yan's entries by birthdate, then each event by id.
function mockApi(path: string) {
  if (path.startsWith("/competitors")) {
    return Promise.resolve({ data: [YAN_SABRE, YAN_EPEE, YANG_FOIL], total: 3, checkedIn: 0, limit: 100, offset: 0 });
  }
  return Promise.resolve(EVENTS.find(({ id }) => path === `/events/${id}`));
}

function renderList() {
  render(
    <FencerList
      competitors={[YAN_SABRE, YANG_FOIL]}
      source={{ tournamentId: "t1" }}
      total={2}
      pageSize={20}
    />,
  );
}

describe("FencerList", () => {
  beforeAll(installFakeIntersectionObserver);

  beforeEach(() => {
    apiRequestMock.mockReset();
  });

  it("opens a dialog with the tapped fencer's events instead of linking away", async () => {
    apiRequestMock.mockImplementation(mockApi);
    renderList();

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^yan wang/i }));

    const dialog = await screen.findByRole("dialog", { name: "Yan Wang" });
    expect(within(dialog).getByText(/NYAC Fencing/)).toBeInTheDocument();
    const rows = await within(dialog).findAllByRole("link");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Dec 5 · 9:00 AMCadet Men's ÉpéeCompleted",
      "Dec 6 · 1:30 PMCadet Men's SabreIn Progress",
    ]);
    expect(rows[1]).toHaveAttribute("href", "/tournaments/t1/events/sabre/pooling");
  });

  it("shows the error when the fencer's events can't load", async () => {
    apiRequestMock.mockRejectedValue(new Error("Network down"));
    renderList();

    fireEvent.click(screen.getByRole("button", { name: /^yan wang/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Network down");
  });
});
