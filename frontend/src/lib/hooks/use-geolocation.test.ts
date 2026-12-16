import { act, renderHook } from "@testing-library/react";

import { useGeolocation } from "@/lib/hooks/use-geolocation";

const PERMISSION_DENIED = 1;
const POSITION_UNAVAILABLE = 2;

function stubGeolocation(getCurrentPosition: jest.Mock) {
  Object.defineProperty(navigator, "geolocation", {
    value: { getCurrentPosition },
    configurable: true,
  });
}

function removeGeolocation() {
  Object.defineProperty(navigator, "geolocation", {
    value: undefined,
    configurable: true,
  });
}

function grants(latitude: number, longitude: number) {
  return jest.fn((onSuccess: PositionCallback) =>
    onSuccess({ coords: { latitude, longitude } } as GeolocationPosition),
  );
}

function refuses(code: number) {
  return jest.fn((_onSuccess: PositionCallback, onError: PositionErrorCallback) =>
    onError({ code, PERMISSION_DENIED } as GeolocationPositionError),
  );
}

describe("useGeolocation", () => {
  it("starts idle with no point", () => {
    const { result } = renderHook(() => useGeolocation());

    expect(result.current.status).toBe("idle");
    expect(result.current.point).toBeNull();
  });

  it("rounds a granted position to four decimals", () => {
    stubGeolocation(grants(42.36011111, -71.05891111));
    const { result } = renderHook(() => useGeolocation());

    act(() => result.current.request());

    expect(result.current.status).toBe("ready");
    expect(result.current.point).toBe("42.3601,-71.0589");
  });

  it("runs the onReady callback once a granted position lands", () => {
    stubGeolocation(grants(42.3601, -71.0589));
    const { result } = renderHook(() => useGeolocation());
    const onReady = jest.fn();

    act(() => result.current.request(onReady));

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it.each([
    { name: "a refusal", code: PERMISSION_DENIED, want: "denied" },
    { name: "a failure", code: POSITION_UNAVAILABLE, want: "unavailable" },
  ])("reports $want after $name and does not run onReady", ({ code, want }) => {
    stubGeolocation(refuses(code));
    const { result } = renderHook(() => useGeolocation());
    const onReady = jest.fn();

    act(() => result.current.request(onReady));

    expect(result.current.status).toBe(want);
    expect(result.current.point).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it("reports unavailable and does not run onReady where the browser has no geolocation", () => {
    removeGeolocation();
    const { result } = renderHook(() => useGeolocation());
    const onReady = jest.fn();

    act(() => result.current.request(onReady));

    expect(result.current.status).toBe("unavailable");
    expect(onReady).not.toHaveBeenCalled();
  });

  it("adopts a point already in the URL without prompting", () => {
    const getCurrentPosition = grants(0, 0);
    stubGeolocation(getCurrentPosition);
    const { result } = renderHook(() => useGeolocation());

    act(() => result.current.adopt("42.3601,-71.0589"));

    expect(result.current.status).toBe("ready");
    expect(result.current.point).toBe("42.3601,-71.0589");
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it("clears the point on reset", () => {
    stubGeolocation(grants(42.3601, -71.0589));
    const { result } = renderHook(() => useGeolocation());

    act(() => result.current.request());
    act(() => result.current.reset());

    expect(result.current.status).toBe("idle");
    expect(result.current.point).toBeNull();
  });
});
