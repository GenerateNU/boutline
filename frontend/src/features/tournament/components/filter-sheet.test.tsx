import { act, fireEvent, render, screen } from "@testing-library/react";

import { FilterSheet } from "@/features/tournament/components/filter-sheet";
import { apiRequest } from "@/services/api-request";

const replace = jest.fn();
let currentParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/tournaments",
  useSearchParams: () => currentParams,
}));
jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const BOSTON = {
  id: "42.360100,-71.058900",
  label: "Boston, MA, United States of America",
  locality: "Boston",
  state_code: "MA",
  state: "Massachusetts",
  country_code: "us",
  latitude: 42.3601,
  longitude: -71.0589,
  result_type: "city",
};

const BUDAPEST = {
  ...BOSTON,
  id: "47.497900,19.040200",
  label: "Budapest, Hungary",
  locality: "Budapest",
  state_code: "",
  state: "",
  country_code: "hu",
  latitude: 47.4979,
  longitude: 19.0402,
};

function respond(path: string) {
  if (path.startsWith("/clubs")) {
    return {
      data: [
        { name: "Boston Blade Club", competitorCount: 3 },
        { name: "Salle Nord", competitorCount: 1 },
      ],
    };
  }

  if (path.startsWith("/locations")) {
    return { data: [BOSTON, BUDAPEST], limit: 6 };
  }

  return {
    data: [
      { code: "CA", tournament_count: 1 },
      { code: "FR", tournament_count: 2 },
      { code: "US", tournament_count: 5 },
    ],
  };
}

// granted / denied / pending, so each geolocation path can be exercised without
// a real permission prompt.
let geolocationOutcome: "granted" | "denied" | "pending" = "granted";

function stubGeolocation() {
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: {
      getCurrentPosition: (
        onSuccess: PositionCallback,
        onError: PositionErrorCallback,
      ) => {
        if (geolocationOutcome === "granted") {
          onSuccess({ coords: { latitude: 42.3601, longitude: -71.0589 } } as GeolocationPosition);
        } else if (geolocationOutcome === "denied") {
          onError({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError);
        }
      },
    },
  });
}

async function searchLocation(term: string) {
  typeInto("Location", term);
  await act(async () => {
    jest.advanceTimersByTime(400);
  });
}

function typeInto(name: string, value: string) {
  const box = screen.getByRole("searchbox", { name });
  fireEvent.focus(box);
  fireEvent.change(box, { target: { value } });
}

function pressEnter(name: string) {
  fireEvent.keyDown(screen.getByRole("searchbox", { name }), { key: "Enter" });
}

async function openSheet(visibility?: "public" | "private") {
  render(<FilterSheet visibility={visibility} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Filter tournaments" }));
  });
}

describe("FilterSheet", () => {
  beforeEach(() => {
    replace.mockClear();
    apiRequestMock.mockReset();
    apiRequestMock.mockImplementation(async (path) => respond(String(path)) as never);
    currentParams = new URLSearchParams();
    geolocationOutcome = "granted";
    stubGeolocation();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("loads countries on open but shows no suggestions until typing", async () => {
    await openSheet("public");

    expect(apiRequestMock.mock.calls.map(([path]) => path)).toEqual(["/countries?visibility=public"]);
    expect(screen.queryByRole("button", { name: "Salle Nord" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "France" })).not.toBeInTheDocument();
  });

  it("lists Country before Club, as in the Figma", async () => {
    await openSheet();

    expect(screen.getAllByRole("searchbox").map((box) => box.getAttribute("aria-label"))).toEqual([
      "Location",
      "State",
      "Country",
      "Club",
    ]);
  });

  it("shows a spinner for clubs and countries while each search loads", async () => {
    jest.useFakeTimers();
    apiRequestMock.mockReturnValue(new Promise(() => {}));
    await openSheet();

    typeInto("Country", "fr");
    typeInto("Club", "sal");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.getAllByRole("status")).toHaveLength(2);
  });

  it("sets club and country params on submit", async () => {
    jest.useFakeTimers();
    await openSheet();

    typeInto("Club", "sal");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    fireEvent.click(screen.getByRole("button", { name: "Salle Nord" }));
    typeInto("Country", "fran");
    fireEvent.click(screen.getByRole("button", { name: "France" }));
    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?club=Salle+Nord&country=FR", {
      scroll: false,
    });
  });

  it("shows picked filters as tags that can be removed", async () => {
    currentParams = new URLSearchParams("club=Tokyo+Fencing+Club&country=FR");
    await openSheet();

    expect(screen.getByText("France")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove Tokyo Fencing Club" }));
    expect(screen.queryByText("Tokyo Fencing Club")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?country=FR", { scroll: false });
  });

  it("clears club and country on Clear All", async () => {
    currentParams = new URLSearchParams("club=Salle+Nord&country=FR&query=open");
    await openSheet();

    fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?query=open", { scroll: false });
  });

  it("cancels a pending club search on Clear All", async () => {
    jest.useFakeTimers();
    await openSheet();

    typeInto("Club", "Sal");
    apiRequestMock.mockClear();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
      jest.advanceTimersByTime(300);
    });

    expect(apiRequestMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Salle Nord" })).not.toBeInTheDocument();
  });

  it("skips malformed country codes instead of crashing", async () => {
    apiRequestMock.mockImplementation(async (path) =>
      (String(path).startsWith("/countries")
        ? { data: [{ code: "USA", tournament_count: 1 }, { code: "FR", tournament_count: 2 }] }
        : respond(String(path))) as never,
    );
    await openSheet();
    typeInto("Country", "fr");

    expect(screen.getByRole("button", { name: "France" })).toBeInTheDocument();
    expect(screen.queryByText("USA")).not.toBeInTheDocument();
  });

  it.each([
    { term: "fran", want: "France", hidden: ["Canada", "United States"] },
    { term: "United", want: "United States", hidden: ["France", "Canada"] },
  ])("filters country chips by $term", async ({ term, want, hidden }) => {
    await openSheet();

    typeInto("Country", term);

    expect(screen.getByRole("button", { name: want })).toBeInTheDocument();
    for (const name of hidden) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });

  it("commits typed Club text on Enter, applies it, and leaves the sheet open", async () => {
    await openSheet();

    typeInto("Club", "Unlisted Fencing Club");
    pressEnter("Club");

    expect(screen.getByText("Unlisted Fencing Club")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Club" })).toHaveValue("");
    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?club=Unlisted+Fencing+Club", {
      scroll: false,
    });
  });

  it("applies pending Club text on Show Tournaments without pressing Enter", async () => {
    await openSheet();

    typeInto("Club", "Pending Club");
    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments?club=Pending+Club", { scroll: false });
  });

  it("does nothing when Enter is pressed in Country, which stays pick-only", async () => {
    await openSheet();

    typeInto("Country", "fran");
    pressEnter("Country");

    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox", { name: "Country" })).toHaveValue("fran");

    fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

    expect(replace).toHaveBeenLastCalledWith("/tournaments", { scroll: false });
  });

  describe("location", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    it("keeps the radius slider disabled until there is somewhere to measure from", async () => {
      await openSheet();

      expect(screen.getByRole("slider", { name: "Distance" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });

    // One request is one billed credit, so a partial word must not cost one.
    it("does not search for a location below three characters", async () => {
      await openSheet();

      await searchLocation("bo");

      expect(apiRequestMock.mock.calls.filter(([path]) => String(path).startsWith("/locations"))).toHaveLength(0);
    });

    it("sends a searched place with its label and the radius", async () => {
      await openSheet();

      await searchLocation("bos");
      fireEvent.click(screen.getByRole("button", { name: BOSTON.label }));
      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

      const url = String(replace.mock.lastCall?.[0]);
      expect(url).toContain("near=42.3601%2C-71.0589");
      expect(url).toContain("radius_mi=50");
      expect(url).toContain("near_label=Boston%2C+MA");
    });

    it("sends the device's point with no label, which is what means \"me\"", async () => {
      await openSheet();

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
      });
      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

      const url = String(replace.mock.lastCall?.[0]);
      expect(url).toContain("near=42.3601%2C-71.0589");
      expect(url).not.toContain("near_label");
    });

    it("enables the slider once a place is picked and sends the chosen radius", async () => {
      await openSheet();

      await searchLocation("bos");
      fireEvent.click(screen.getByRole("button", { name: BOSTON.label }));

      const slider = screen.getByRole("slider", { name: "Distance" });
      expect(slider).not.toHaveAttribute("aria-disabled", "true");

      fireEvent.keyDown(slider, { key: "ArrowRight" });
      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

      expect(String(replace.mock.lastCall?.[0])).toContain("radius_mi=60");
    });

    // The two origins are one piece of state, so choosing one drops the other.
    it("replaces the device's point when a place is picked", async () => {
      await openSheet();

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
      });
      await searchLocation("buda");
      fireEvent.click(screen.getByRole("button", { name: BUDAPEST.label }));
      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

      const url = String(replace.mock.lastCall?.[0]);
      expect(url).toContain("near=47.4979%2C19.0402");
      expect(url).toContain("near_label=Budapest");
    });

    it("drops the state code from a label when the provider had none", async () => {
      await openSheet();

      await searchLocation("buda");
      fireEvent.click(screen.getByRole("button", { name: BUDAPEST.label }));

      expect(screen.getByText("Budapest")).toBeInTheDocument();
    });

    it("explains a refused permission in place and leaves the rest working", async () => {
      geolocationOutcome = "denied";
      await openSheet();

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
      });

      expect(screen.getByText(/Location access is off/)).toBeInTheDocument();
      expect(screen.getByRole("slider", { name: "Distance" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );

      await searchLocation("bos");
      expect(screen.getByRole("button", { name: BOSTON.label })).toBeInTheDocument();
    });

    it("keeps a picked place when a later location request is denied", async () => {
      await openSheet();

      await searchLocation("bos");
      fireEvent.click(screen.getByRole("button", { name: BOSTON.label }));

      geolocationOutcome = "denied";
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
      });

      expect(screen.getByText("Boston, MA")).toBeInTheDocument();
      expect(screen.getByText(/Location access is off/)).toBeInTheDocument();
      expect(screen.getByRole("slider", { name: "Distance" })).not.toHaveAttribute(
        "aria-disabled",
        "true",
      );

      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

      const url = String(replace.mock.lastCall?.[0]);
      expect(url).toContain("near=42.3601%2C-71.0589");
      expect(url).toContain("near_label=Boston%2C+MA");
    });

    it("adopts a point already in the URL without asking for permission again", async () => {
      currentParams = new URLSearchParams("near=41.8240,-71.4128&radius_mi=100&near_label=Providence,+RI");
      await openSheet();

      expect(screen.getByText("Providence, RI")).toBeInTheDocument();
      expect(screen.getByRole("slider", { name: "Distance" })).not.toHaveAttribute(
        "aria-disabled",
        "true",
      );
      expect(screen.getByText("Within 100 mi of Providence, RI")).toBeInTheDocument();
    });

    it("dismissing the location chip clears the point and disables the slider", async () => {
      currentParams = new URLSearchParams("near=41.8240,-71.4128&radius_mi=100&near_label=Providence,+RI");
      await openSheet();

      fireEvent.click(screen.getByRole("button", { name: "Remove Providence, RI" }));

      expect(screen.getByRole("slider", { name: "Distance" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );

      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));
      const url = String(replace.mock.lastCall?.[0]);
      expect(url).not.toContain("near");
      expect(url).not.toContain("radius_mi");
    });

    it("sets the state param and clears the retired gazetteer place param", async () => {
      currentParams = new URLSearchParams("place=boston-ma&country=US");
      await openSheet();

      typeInto("State", "Massach");
      await act(async () => {
        jest.advanceTimersByTime(300);
      });
      fireEvent.click(screen.getByRole("button", { name: "Massachusetts" }));
      fireEvent.click(screen.getByRole("button", { name: "Show Tournaments" }));

      const url = String(replace.mock.lastCall?.[0]);
      expect(url).toContain("state=MA");
      expect(url).not.toContain("place=");
      // country is a live filter now (restored alongside the geocoder), not a
      // retired gazetteer param, so it survives the submit unlike `place`.
      expect(url).toContain("country=US");
    });
  });
});
