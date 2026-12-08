// Fades a tab's pattern in from white under its tabs, between the pattern (-z-10) and the content.
function PatternEdgeFade() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-5 h-20 bg-linear-to-b from-background to-transparent"
    />
  );
}

export { PatternEdgeFade };
