import { act, render, screen } from "@testing-library/react";

import { useIsStuck } from "@/lib/hooks/use-is-stuck";

let report: (entry: Partial<IntersectionObserverEntry>) => void = () => {};
let rootMargin: string | undefined;

beforeAll(() => {
  global.IntersectionObserver = class {
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      rootMargin = options?.rootMargin;
      report = (entry) => callback([entry as IntersectionObserverEntry], this as never);
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver;
});

function Sticky() {
  const { sentinelRef, stuck } = useIsStuck(16);
  return (
    <>
      <div ref={sentinelRef} />
      <p>{stuck ? "stuck" : "resting"}</p>
    </>
  );
}

describe("useIsStuck", () => {
  it("watches the line the element sticks at", () => {
    render(<Sticky />);

    expect(rootMargin).toBe("-16px 0px 0px 0px");
    expect(screen.getByText("resting")).toBeInTheDocument();
  });

  it.each([
    { name: "in view", isIntersecting: true, top: 40, want: "resting" },
    { name: "scrolled above the line", isIntersecting: false, top: -10, want: "stuck" },
    { name: "still below the fold", isIntersecting: false, top: 900, want: "resting" },
  ])("is $want with the sentinel $name", ({ isIntersecting, top, want }) => {
    render(<Sticky />);

    act(() =>
      report({
        isIntersecting,
        boundingClientRect: { top } as DOMRectReadOnly,
        rootBounds: { top: 16 } as DOMRectReadOnly,
      }),
    );

    expect(screen.getByText(want)).toBeInTheDocument();
  });
});
