import { act, fireEvent, render, screen } from "@testing-library/react";

import { apiRequest } from "@/services/api-request";

import type { EventPools } from "@/services/referee/get-tournament-pools";
import { RefereeFilterSheet } from "./referee-filter-sheet";

const replace = jest.fn();
let currentParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/referees",
  useSearchParams: () => currentParams,
}));
jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const SAM = { first_name: "Sam", last_name: "Rivera", email: "sam.rivera@boutline.dev" };

// The filter offers every pool and bout, started or not.
const EVENTS: EventPools[] = [
  {
    id: "e-1",
    name: "Y14 Foil",
    pools: [
      {
        id: "p-1",
        label: "Pool 1",
        open: false,
        referee: null,
        bouts: [
          { id: "b-1", label: "Bout 1", upcoming: false, referee: null },
          { id: "b-2", label: "Bout 2", upcoming: true, referee: null },
        ],
      },
    ],
  },
  { id: "e-2", name: "Cadet Epee", pools: [] },
];

beforeAll(() => {
  // jsdom lacks these; Radix calls them when opening and picking items.
  Element.prototype.scrollIntoView = jest.fn();
  Element.prototype.hasPointerCapture = jest.fn();
  Element.prototype.releasePointerCapture = jest.fn();
});

function pick(field: string, option: string) {
  fireEvent.keyDown(screen.getByRole("combobox", { name: field }), { key: "Enter" });
  fireEvent.click(screen.getByRole("option", { name: option }));
}

async function openSheet(canSearchEmails = true) {
  render(<RefereeFilterSheet tournamentId="t 1" canSearchEmails={canSearchEmails} events={EVENTS} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Filter referees" }));
  });
}

async function search(field: string, term: string) {
  const box = screen.getByRole("searchbox", { name: field });
  fireEvent.focus(box);
  fireEvent.change(box, { target: { value: term } });
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
}

function showReferees() {
  fireEvent.click(screen.getByRole("button", { name: "Show Referees" }));
}

describe("RefereeFilterSheet", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    replace.mockClear();
    apiRequestMock.mockReset();
    apiRequestMock.mockResolvedValue({ data: [SAM], total: 1, limit: 10, offset: 0 });
    currentParams = new URLSearchParams();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    { who: "an admin", canSearchEmails: true, fields: ["Referee", "Email"] },
    { who: "a referee", canSearchEmails: false, fields: ["Referee"] },
  ])("shows $who the fields they can filter by", async ({ canSearchEmails, fields }) => {
    await openSheet(canSearchEmails);

    expect(screen.getAllByRole("searchbox").map((box) => box.getAttribute("aria-label"))).toEqual(fields);
  });

  it.each([
    {
      field: "Referee",
      term: "riv",
      pick: "Sam Rivera",
      request: "/tournaments/t%201/users?role=referee&limit=10&q=riv",
      url: "/referees?q=Sam+Rivera",
    },
    {
      field: "Email",
      term: "sam@",
      pick: "sam.rivera@boutline.dev",
      request: "/tournaments/t%201/users?role=referee&limit=10&email=sam%40",
      url: "/referees?email=sam.rivera%40boutline.dev",
    },
  ])("filters by a $field picked from the referees found", async ({ field, term, pick, request, url }) => {
    await openSheet();

    await search(field, term);
    fireEvent.click(screen.getByRole("button", { name: pick }));
    showReferees();

    expect(apiRequestMock).toHaveBeenLastCalledWith(request);
    expect(replace).toHaveBeenLastCalledWith(url, { scroll: false });
  });

  it("filters by a status, event, pool and bout picked in the sheet", async () => {
    await openSheet();

    fireEvent.click(screen.getByRole("radio", { name: "Scheduled" }));
    pick("Event Name", "Y14 Foil");
    pick("Pool Number", "Pool 1");
    pick("Bout Number", "Bout 1");
    showReferees();

    expect(replace).toHaveBeenLastCalledWith("/referees?status=scheduled&event=e-1&pool=p-1&bout=b-1", {
      scroll: false,
    });
  });

  it("keeps an email filter it doesn't show when applying other filters", async () => {
    currentParams = new URLSearchParams("email=sam%40");
    await openSheet(false);

    fireEvent.click(screen.getByRole("radio", { name: "Occupied" }));
    showReferees();

    expect(replace).toHaveBeenLastCalledWith("/referees?email=sam%40&status=occupied", { scroll: false });
  });

  it("opens seeded from the URL, with a tag for each filter", async () => {
    currentParams = new URLSearchParams("email=sam%40&status=available&event=e-1&pool=p-1&bout=b-2");
    await openSheet();

    for (const tag of ["Email: sam@", "Status: Available", "Event: Y14 Foil", "Pool: Pool 1", "Bout: Bout 2"]) {
      expect(screen.getByRole("button", { name: `Remove ${tag}` })).toBeInTheDocument();
    }
  });

  it.each([
    { removed: "Pool: Pool 1", url: "/referees?status=available&event=e-1" },
    { removed: "Event: Y14 Foil", url: "/referees?status=available" },
  ])("removing the $removed tag removes the tags under it", async ({ removed, url }) => {
    currentParams = new URLSearchParams("status=available&event=e-1&pool=p-1&bout=b-2");
    await openSheet();

    fireEvent.click(screen.getByRole("button", { name: `Remove ${removed}` }));
    showReferees();

    expect(replace).toHaveBeenLastCalledWith(url, { scroll: false });
  });

  it("Clear All drops every filter", async () => {
    currentParams = new URLSearchParams("email=sam%40&status=available&event=e-1&pool=p-1&bout=b-2");
    await openSheet();

    fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
    showReferees();

    expect(replace).toHaveBeenLastCalledWith("/referees", { scroll: false });
  });
});
