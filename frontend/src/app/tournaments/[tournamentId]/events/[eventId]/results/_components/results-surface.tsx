import { EventTabBackground } from "../../_components/event-tab-background";

interface ResultsSurfaceProps {
  // Qualifying manages its own inner scrolling within a fixed height; the other
  // states scroll with the page, so they use the full Figma frame height instead.
  fill?: boolean;
  children: React.ReactNode;
}

function ResultsSurface({ fill = false, children }: ResultsSurfaceProps) {
  const className = fill
    ? "relative isolate -mx-4 h-[calc(100dvh-12.5rem)] overflow-clip bg-fencing-white px-4 pt-4"
    : "relative isolate -mx-4 -mb-20 min-h-[calc(100dvh-12.5rem)] overflow-clip bg-fencing-white px-4 pt-4 pb-20";

  return (
    <div className={className}>
      <EventTabBackground />
      {children}
    </div>
  );
}

export { ResultsSurface };
