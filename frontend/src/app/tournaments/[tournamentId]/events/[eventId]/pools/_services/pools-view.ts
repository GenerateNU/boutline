export type PoolsView = "pools" | "results";

// Anything but ?view=results shows the pools, so a stale or mistyped link still lands on a view.
export function poolsView(value: string | null): PoolsView {
  return value === "results" ? "results" : "pools";
}
