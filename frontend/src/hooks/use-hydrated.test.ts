import { renderHook } from "@testing-library/react";

import { useHydrated } from "@/hooks/use-hydrated";

describe("useHydrated", () => {
  it("is true once rendered on the client", () => {
    const { result } = renderHook(() => useHydrated());
    expect(result.current).toBe(true);
  });
});
