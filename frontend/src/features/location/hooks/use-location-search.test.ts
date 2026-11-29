import { act, renderHook } from "@testing-library/react";

import { useLocationSearch } from "@/features/location/hooks/use-location-search";
import { apiRequest } from "@/services/api-request";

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

const ROXBURY = {
  ...BOSTON,
  id: "42.331300,-71.095200",
  label: "Roxbury Crossing, Boston, MA 02120, United States of America",
  locality: "Roxbury Crossing",
  latitude: 42.3313,
  longitude: -71.0952,
  result_type: "suburb",
};

async function type(result: { current: ReturnType<typeof useLocationSearch> }, term: string) {
  act(() => result.current.change(term));
  await act(async () => {
    jest.advanceTimersByTime(400);
  });
}

describe("useLocationSearch", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    apiRequestMock.mockReset();
    apiRequestMock.mockImplementation(async () => ({ data: [BOSTON, ROXBURY], limit: 6 }) as never);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("starts with nothing picked and no suggestions", () => {
    const { result } = renderHook(() => useLocationSearch());

    expect(result.current.picked).toBeNull();
    expect(result.current.suggestions).toBeNull();
  });

  // One request is one billed credit, so a partial word must not cost anything.
  it.each([
    { name: "one character", term: "b", wantCalls: 0, wantSuggestions: null },
    { name: "two characters", term: "bo", wantCalls: 0, wantSuggestions: null },
    { name: "three characters", term: "bos", wantCalls: 1, wantSuggestions: 2 },
  ])("searching $name makes $wantCalls requests", async ({ term, wantCalls, wantSuggestions }) => {
    const { result } = renderHook(() => useLocationSearch());

    await type(result, term);

    expect(apiRequestMock).toHaveBeenCalledTimes(wantCalls);
    if (wantSuggestions === null) {
      expect(result.current.suggestions).toBeNull();
    } else {
      expect(result.current.suggestions).toHaveLength(wantSuggestions);
    }
  });

  it("asks the proxy, never the provider directly", async () => {
    const { result } = renderHook(() => useLocationSearch());

    await type(result, "boston");

    const path = String(apiRequestMock.mock.calls[0][0]);
    expect(path).toContain("/locations?");
    expect(path).toContain("q=boston");
    expect(path).not.toContain("apiKey");
  });

  it("keeps the whole picked suggestion, not just its label", async () => {
    const { result } = renderHook(() => useLocationSearch());

    await type(result, "roxbury");
    act(() => result.current.pick(ROXBURY.id));

    expect(result.current.picked).toEqual(ROXBURY);
    // The coordinates are the point of the pick; a label alone could not filter.
    expect(result.current.picked?.latitude).toBeCloseTo(42.3313);
    expect(result.current.picked?.locality).toBe("Roxbury Crossing");
  });

  it("empties the search box after a pick", async () => {
    const { result } = renderHook(() => useLocationSearch());

    await type(result, "bos");
    act(() => result.current.pick(BOSTON.id));

    expect(result.current.query).toBe("");
    expect(result.current.suggestions).toBeNull();
  });

  it("ignores a pick for an id that is not in the list", async () => {
    const { result } = renderHook(() => useLocationSearch());

    await type(result, "bos");
    act(() => result.current.pick("0.000000,0.000000"));

    expect(result.current.picked).toBeNull();
  });

  it("reset adopts a location without searching for it", async () => {
    const { result } = renderHook(() => useLocationSearch());

    act(() => result.current.reset(BOSTON));

    expect(result.current.picked).toEqual(BOSTON);
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("reports a failed search without clearing the pick", async () => {
    const { result } = renderHook(() => useLocationSearch());

    await type(result, "bos");
    act(() => result.current.pick(BOSTON.id));

    apiRequestMock.mockRejectedValue(new Error("offline"));
    await type(result, "cam");

    expect(result.current.failed).toBe(true);
    expect(result.current.picked).toEqual(BOSTON);
  });
});
