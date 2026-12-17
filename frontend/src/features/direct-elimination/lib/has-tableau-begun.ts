import { DirectElimination } from "@/features/direct-elimination/types/direct-elimination";

export function hasTableauBegun(directElimination: DirectElimination | null): boolean {
  return directElimination?.status === "active" || directElimination?.status === "ended";
}
