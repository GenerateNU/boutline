import { render, screen } from "@testing-library/react";
import { isHTTPAccessFallbackError } from "next/dist/client/components/http-access-fallback/http-access-fallback";

import EventLayout from "@/app/tournaments/[tournamentId]/events/[eventId]/layout";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { getEvent } from "@/features/event/services/getEvent";
import { getTournament } from "@/features/tournament/services/getTournament";
import { ApiError } from "@/services/api-request";
import { TournamentEvent } from "@/features/event/types/event";
import { Tournament } from "@/features/tournament/types/tournament";
import { DirectElimination } from "@/types/direct-elimination";

jest.mock("next/navigation", () => ({
  ...jest.requireActual("next/navigation"),
  useParams: () => ({ tournamentId: "t1", eventId: "e1" }),
  usePathname: () => "/tournaments/t1/events/e1/pooling",
}));
jest.mock("../../../../../features/direct-elimination/services/get-event-direct-elimination");
jest.mock("../../../../../features/event/services/getEvent");
jest.mock("../../../../../features/tournament/services/getTournament");

const TOURNAMENT = { id: "t1", name: "Open" } as Tournament;
const EVENT = { id: "e1", tournament_id: "t1", name: "U15 Épée" } as TournamentEvent;

function renderLayout() {
  return EventLayout({
    children: null,
    params: Promise.resolve({ tournamentId: "t1", eventId: "e1" }),
  });
}

describe("EventLayout", () => {
  beforeEach(() => {
    jest.mocked(getTournament).mockResolvedValue(TOURNAMENT);
    jest.mocked(getEvent).mockResolvedValue(EVENT);
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    {
      name: "hides Results when the tableau lookup fails",
      de: () => Promise.reject(new ApiError("boom", 500)),
      results: false,
    },
    {
      name: "shows Results once the tableau is active",
      de: () => Promise.resolve({ status: "active" } as DirectElimination),
      results: true,
    },
  ])("$name", async ({ de, results }) => {
    jest.mocked(getEventDirectElimination).mockImplementation(de);

    render(await renderLayout());

    expect(screen.queryByRole("link", { name: "Results" }) !== null).toBe(results);
    expect(screen.getByRole("link", { name: "Pools" })).toBeTruthy();
  });

  it("rejects with the error when the event fails to load", async () => {
    const error = new ApiError("boom", 500);
    jest.mocked(getEvent).mockRejectedValue(error);
    jest.mocked(getEventDirectElimination).mockResolvedValue(null);

    await expect(renderLayout()).rejects.toBe(error);
  });

  it("rejects with a not-found error when the event is missing", async () => {
    jest.mocked(getEvent).mockResolvedValue(null);
    jest.mocked(getEventDirectElimination).mockResolvedValue(null);

    const error = await renderLayout().catch((caught) => caught);

    expect(isHTTPAccessFallbackError(error)).toBe(true);
  });
});
