// Fades the tab's pattern in from the page's white, so it doesn't start on a hard edge
// under the tabs. Between the pattern (-z-10) and the content.
export function PatternEdgeFade() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-5 h-20 bg-linear-to-b from-background to-transparent"
    />
  );
}
