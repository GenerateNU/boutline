import { DirectElimination } from "@/types/direct-elimination";

export function hasTableauBegun(directElimination: DirectElimination | null): boolean {
  return directElimination?.status === "active" || directElimination?.status === "ended";
}
